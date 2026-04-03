import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ChatService } from './chat.service';
import { AutomationRunnerService } from './automation-runner.service';
import { EmailNotificationService } from './email-notification.service';
import { PrismaService } from '../../prisma';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('ChatService', () => {
  let service: ChatService;
  let prisma: jest.Mocked<PrismaService>;

  const mockTenant = {
    id: 'tenant-1',
    name: 'Test Business',
    slug: 'test-business',
    botName: 'TestBot',
    language: 'español',
    sector: 'retail',
    businessDescription: 'A test business',
    welcomeMessage: 'Bienvenido!',
    faqContent: 'We sell products.',
    businessHours: {
      lunes: { open: '09:00', close: '18:00' },
      sabado: { closed: true },
    },
    systemPrompt: null,
    whatsappInstanceId: 'saas-test-business',
    whatsappConnected: true,
    whatsappPhoneNumber: '34600000000',
    plan: 'STARTER',
    status: 'ACTIVE',
    messagesPerMonth: 1000,
    messagesUsed: 10,
    ownerUserId: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTools = [
    {
      id: 'tool-1',
      tenantId: 'tenant-1',
      name: 'get_business_info',
      description: 'Get business information',
      parameters: { type: 'object', properties: { query: { type: 'string' } } },
      enabled: true,
      createdAt: new Date(),
    },
    {
      id: 'tool-2',
      tenantId: 'tenant-1',
      name: 'get_business_hours',
      description: 'Get business hours',
      parameters: { type: 'object', properties: { day: { type: 'string' } } },
      enabled: true,
      createdAt: new Date(),
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: {
            tenant: { findUnique: jest.fn(), aggregate: jest.fn(), update: jest.fn() },
            tenantTool: { findMany: jest.fn() },
            whatsAppConversation: { findUnique: jest.fn() },
            whatsAppMessageLog: { findMany: jest.fn(), create: jest.fn(), updateMany: jest.fn() },
            lead: { create: jest.fn() },
            appointment: { create: jest.fn() },
            $transaction: jest.fn((args: any[]) => Promise.resolve(args)),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const map: Record<string, string> = {
                SENTINEL_AI_URL: 'http://localhost:5002',
                PLATFORM_URL: 'http://localhost:3011',
              };
              return map[key];
            }),
            get: jest.fn((key: string) => undefined),
          },
        },
        {
          provide: AutomationRunnerService,
          useValue: {
            evaluate: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: EmailNotificationService,
          useValue: {
            notifyNewLead: jest.fn().mockResolvedValue(undefined),
            notifyNewAppointment: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    prisma = module.get(PrismaService);
    mockFetch.mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('handleMessage', () => {
    const incomingMsg = {
      tenantId: 'tenant-1',
      from: '34600111222',
      message: 'Hola, ¿qué tal?',
      messageId: 'msg-123',
      pushName: 'Juan',
      conversationId: '1',
    };

    const setupMocksForMessage = () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      (prisma.tenantTool.findMany as jest.Mock).mockResolvedValue(mockTools);
      (prisma.tenant.aggregate as jest.Mock).mockResolvedValue({ _sum: { messagesUsed: 10 } });
      (prisma.whatsAppConversation.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        handedOffToAgent: false,
      });
      (prisma.whatsAppMessageLog.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({});
      (prisma.whatsAppMessageLog.updateMany as jest.Mock).mockResolvedValue({});
      (prisma as any).$transaction.mockImplementation((args: any[]) => Promise.resolve(args));
    };

    it('should skip if tenant not found', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(null);

      await service.handleMessage(incomingMsg);

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should skip if conversation is handed off to agent', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      (prisma.tenantTool.findMany as jest.Mock).mockResolvedValue(mockTools);
      (prisma.tenant.aggregate as jest.Mock).mockResolvedValue({ _sum: { messagesUsed: 10 } });
      (prisma.whatsAppConversation.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        handedOffToAgent: true,
      });

      await service.handleMessage(incomingMsg);

      // Should not call Sentinel AI
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should call Sentinel AI and set intent to general_conversation when no tools used', async () => {
      setupMocksForMessage();

      // Mock Sentinel AI response (no tool_calls)
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            choices: [{ message: { content: '¡Hola! ¿En qué puedo ayudarte?', tool_calls: null } }],
          }),
        })
        // Mock Platform send response
        .mockResolvedValueOnce({ ok: true });

      await service.handleMessage(incomingMsg);

      // Should have called Sentinel AI
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:5002/api/v1/ai/chat/completion',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'x-tenant': 'tenant-1' }),
        }),
      );

      // Should have called Platform to send response
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3011/api/v1/whatsapp/send',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('¡Hola! ¿En qué puedo ayudarte?'),
        }),
      );

      // Should have persisted outgoing message with intent and no toolUsed
      expect(prisma.whatsAppMessageLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          direction: 'outgoing',
          content: '¡Hola! ¿En qué puedo ayudarte?',
          aiResponse: true,
          toolUsed: null,
          intent: 'general_conversation',
        }),
      });

      // Should update incoming message with intent
      expect(prisma.whatsAppMessageLog.updateMany).toHaveBeenCalledWith({
        where: { messageId: 'msg-123', conversationId: BigInt(1) },
        data: { intent: 'general_conversation' },
      });
    });

    it('should populate toolUsed and derive intent from tool map', async () => {
      setupMocksForMessage();

      // First AI call returns tool_calls
      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            choices: [{
              message: {
                content: null,
                tool_calls: [{
                  id: 'call-1',
                  function: {
                    name: 'get_business_hours',
                    arguments: JSON.stringify({ day: 'lunes' }),
                  },
                }],
              },
            }],
          }),
        })
        // Second AI call (with tool results) returns final response
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            choices: [{ message: { content: 'Nuestro horario el lunes es de 09:00 a 18:00.' } }],
          }),
        })
        // Platform send
        .mockResolvedValueOnce({ ok: true });

      await service.handleMessage(incomingMsg);

      // Should have called AI twice (initial + follow-up with tool results)
      const sentinelCalls = mockFetch.mock.calls.filter(
        (c) => (c[0] as string).includes('5002'),
      );
      expect(sentinelCalls).toHaveLength(2);

      // Should persist with toolUsed and derived intent
      expect(prisma.whatsAppMessageLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          content: 'Nuestro horario el lunes es de 09:00 a 18:00.',
          toolUsed: 'get_business_hours',
          intent: 'hours_inquiry',
        }),
      });

      // Should update incoming message with intent
      expect(prisma.whatsAppMessageLog.updateMany).toHaveBeenCalledWith({
        where: { messageId: 'msg-123', conversationId: BigInt(1) },
        data: { intent: 'hours_inquiry' },
      });
    });

    it('should set intent to tool_call for unknown tools', async () => {
      setupMocksForMessage();

      mockFetch
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            choices: [{
              message: {
                content: null,
                tool_calls: [{
                  id: 'call-1',
                  function: {
                    name: 'unknown_tool',
                    arguments: '{}',
                  },
                }],
              },
            }],
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            choices: [{ message: { content: 'Result from unknown tool.' } }],
          }),
        })
        .mockResolvedValueOnce({ ok: true });

      await service.handleMessage(incomingMsg);

      expect(prisma.whatsAppMessageLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          toolUsed: 'unknown_tool',
          intent: 'tool_call',
        }),
      });
    });
  });

  describe('tenant config cache', () => {
    it('should cache tenant config and reuse it', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(mockTenant);
      (prisma.tenantTool.findMany as jest.Mock).mockResolvedValue(mockTools);
      (prisma.tenant.aggregate as jest.Mock).mockResolvedValue({ _sum: { messagesUsed: 10 } });
      (prisma.whatsAppConversation.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        handedOffToAgent: true, // Skip processing to keep test simple
      });

      const msg = {
        tenantId: 'tenant-1',
        from: '34600111222',
        message: 'Test',
        messageId: 'msg-1',
        conversationId: '1',
      };

      await service.handleMessage(msg);
      await service.handleMessage({ ...msg, messageId: 'msg-2' });

      // Tenant should be loaded only once (cached)
      expect(prisma.tenant.findUnique).toHaveBeenCalledTimes(1);
    });
  });
});
