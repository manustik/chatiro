import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { WhatsAppController } from './whatsapp.controller';
import { WhatsAppService } from './whatsapp.service';
import { PrismaService } from '../../prisma';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('WhatsAppController', () => {
  let controller: WhatsAppController;
  let whatsappService: jest.Mocked<WhatsAppService>;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WhatsAppController],
      providers: [
        {
          provide: WhatsAppService,
          useValue: {
            handleConnectionUpdate: jest.fn(),
            getQrCode: jest.fn(),
            getConnectionStatus: jest.fn(),
            sendMessage: jest.fn(),
            isBotSentMessage: jest.fn().mockReturnValue(false),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            tenant: { findUnique: jest.fn(), update: jest.fn() },
            whatsAppConversation: {
              upsert: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
            },
            whatsAppMessageLog: {
              findUnique: jest.fn(),
              create: jest.fn(),
            },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(() => 'http://localhost:3030'),
            get: jest.fn(() => undefined),
          },
        },
      ],
    }).compile();

    controller = module.get<WhatsAppController>(WhatsAppController);
    whatsappService = module.get(WhatsAppService);
    prisma = module.get(PrismaService);
    mockFetch.mockReset();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('sendMessage', () => {
    it('should send a message via WhatsApp service', async () => {
      (whatsappService.sendMessage as jest.Mock).mockResolvedValue(undefined);

      const result = await controller.sendMessage({
        instanceName: 'saas-demo',
        to: '34600111222',
        text: 'Hola!',
      });

      expect(result).toEqual({ ok: true });
      expect(whatsappService.sendMessage).toHaveBeenCalledWith(
        'saas-demo',
        '34600111222',
        'Hola!',
      );
    });

    it('should return error if fields are missing', async () => {
      const result = await controller.sendMessage({
        instanceName: '',
        to: '34600111222',
        text: 'Hola!',
      });

      expect(result).toEqual({ ok: false, reason: 'missing_fields' });
      expect(whatsappService.sendMessage).not.toHaveBeenCalled();
    });

    it('should handle send failures', async () => {
      (whatsappService.sendMessage as jest.Mock).mockRejectedValue(
        new Error('Evolution API 500'),
      );

      const result = await controller.sendMessage({
        instanceName: 'saas-demo',
        to: '34600111222',
        text: 'Hola!',
      });

      expect(result).toEqual({ ok: false, reason: 'send_failed' });
    });
  });

  describe('handleWebhook', () => {
    it('should ignore non-message events', async () => {
      const result = await controller.handleWebhook('test-slug', {
        event: 'qrcode.updated',
      });

      expect(result).toEqual({ ok: true, ignored: true });
    });

    it('should handle connection.update events', async () => {
      (whatsappService.handleConnectionUpdate as jest.Mock).mockResolvedValue(
        undefined,
      );

      const result = await controller.handleWebhook('test-slug', {
        event: 'connection.update',
        data: { state: 'open' },
      });

      expect(result).toEqual({ ok: true });
      expect(whatsappService.handleConnectionUpdate).toHaveBeenCalledWith(
        'test-slug',
        { state: 'open' },
      );
    });

    it('should skip group messages', async () => {
      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: { remoteJid: '120363@g.us', id: 'msg-1', fromMe: false },
          message: { conversation: 'hello' },
        },
      });

      expect(result).toEqual({ ok: true, ignored: true });
    });

    it('should reject inactive tenants', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
        id: 'tenant-1',
        status: 'INACTIVE',
      });

      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-1',
            fromMe: false,
          },
          message: { conversation: 'hello' },
        },
      });

      expect(result).toEqual({ ok: false, reason: 'tenant_inactive' });
    });

    it('should deduplicate messages', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
        id: 'tenant-1',
        slug: 'test-slug',
        status: 'ACTIVE',
        messagesUsed: 5,
        messagesPerMonth: 1000,
      });

      (prisma.whatsAppMessageLog.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        messageId: 'msg-1',
      });

      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-1',
            fromMe: false,
          },
          message: { conversation: 'hello' },
        },
      });

      expect(result).toEqual({ ok: true, ignored: true, reason: 'duplicate' });
    });

    it('should process valid messages and forward to bot engine', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
        id: 'tenant-1',
        slug: 'test-slug',
        status: 'ACTIVE',
        messagesUsed: 5,
        messagesPerMonth: 1000,
      });
      (prisma.whatsAppMessageLog.findUnique as jest.Mock).mockResolvedValue(
        null,
      );
      (prisma.whatsAppConversation.upsert as jest.Mock).mockResolvedValue({
        id: BigInt(42),
      });
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({});
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});
      mockFetch.mockResolvedValue({ ok: true, text: async () => '' });

      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-abc',
            fromMe: false,
          },
          pushName: 'Juan',
          message: { conversation: 'Hola bot!' },
        },
      });

      expect(result).toEqual({ ok: true });

      // Should persist message
      expect(prisma.whatsAppMessageLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          messageId: 'msg-abc',
          direction: 'incoming',
          content: 'Hola bot!',
        }),
      });

      // Should increment counter
      expect(prisma.tenant.update).toHaveBeenCalledWith({
        where: { id: 'tenant-1' },
        data: { messagesUsed: { increment: 1 } },
      });

      // Should forward to Bot Engine
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3030/api/v1/chat/whatsapp/webhook',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  describe('handleWebhook — agent handoff', () => {
    const activeTenant = {
      id: 'tenant-1',
      slug: 'test-slug',
      status: 'ACTIVE',
      messagesUsed: 5,
      messagesPerMonth: 1000,
    };

    it('should ignore bot echo messages (fromMe sent by bot)', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(activeTenant);
      (whatsappService.isBotSentMessage as jest.Mock).mockReturnValue(true);

      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-bot-echo',
            fromMe: true,
          },
          message: { conversation: 'Respuesta del bot' },
        },
      });

      expect(result).toEqual({ ok: true, ignored: true, reason: 'bot_echo' });
      expect(prisma.whatsAppConversation.update).not.toHaveBeenCalled();
    });

    it('should mark conversation as handed off when agent sends fromMe message', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(activeTenant);
      (prisma.whatsAppConversation.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(10),
        handedOffToAgent: false,
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({});
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({});

      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-agent-1',
            fromMe: true,
          },
          message: { conversation: 'Hola, soy el agente' },
        },
      });

      expect(result).toEqual({ ok: true, action: 'agent_handoff' });
      expect(prisma.whatsAppConversation.update).toHaveBeenCalledWith({
        where: { id: BigInt(10) },
        data: expect.objectContaining({
          handedOffToAgent: true,
        }),
      });
    });

    it('should return conversation to bot when agent sends !bot', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(activeTenant);
      (prisma.whatsAppConversation.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(10),
        handedOffToAgent: true,
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({});

      const result = await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-bot-cmd',
            fromMe: true,
          },
          message: { conversation: '!bot' },
        },
      });

      expect(result).toEqual({ ok: true, action: 'returned_to_bot' });
      expect(prisma.whatsAppConversation.update).toHaveBeenCalledWith({
        where: { id: BigInt(10) },
        data: { handedOffToAgent: false, lastAgentResponseAt: null },
      });
    });

    it('should persist agent message in message log', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(activeTenant);
      (prisma.whatsAppConversation.findUnique as jest.Mock).mockResolvedValue({
        id: BigInt(10),
        handedOffToAgent: true,
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({});
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({});

      await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-agent-2',
            fromMe: true,
          },
          message: { conversation: 'Le confirmo la cita' },
        },
      });

      expect(prisma.whatsAppMessageLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          messageId: 'msg-agent-2',
          direction: 'outgoing',
          content: 'Le confirmo la cita',
          aiResponse: false,
        }),
      });
    });

    it('should auto-return to bot after 30min timeout', async () => {
      const thirtyOneMinutesAgo = new Date(Date.now() - 31 * 60 * 1000);

      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(activeTenant);
      (prisma.whatsAppMessageLog.findUnique as jest.Mock).mockResolvedValue(
        null,
      );
      (prisma.whatsAppConversation.upsert as jest.Mock).mockResolvedValue({
        id: BigInt(10),
        handedOffToAgent: true,
        lastAgentResponseAt: thirtyOneMinutesAgo,
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({});
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({});
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});
      mockFetch.mockResolvedValue({ ok: true, text: async () => '' });

      await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-after-timeout',
            fromMe: false,
          },
          pushName: 'Juan',
          message: { conversation: 'Sigues ahí?' },
        },
      });

      // Should reset handoff
      expect(prisma.whatsAppConversation.update).toHaveBeenCalledWith({
        where: { id: BigInt(10) },
        data: { handedOffToAgent: false, lastAgentResponseAt: null },
      });

      // Should still forward to bot engine
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3030/api/v1/chat/whatsapp/webhook',
        expect.objectContaining({ method: 'POST' }),
      );
    });

    it('should NOT reset handoff if agent responded within 30min', async () => {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(activeTenant);
      (prisma.whatsAppMessageLog.findUnique as jest.Mock).mockResolvedValue(
        null,
      );
      (prisma.whatsAppConversation.upsert as jest.Mock).mockResolvedValue({
        id: BigInt(10),
        handedOffToAgent: true,
        lastAgentResponseAt: fiveMinutesAgo,
      });
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({});
      (prisma.tenant.update as jest.Mock).mockResolvedValue({});
      mockFetch.mockResolvedValue({ ok: true, text: async () => '' });

      await controller.handleWebhook('test-slug', {
        event: 'messages.upsert',
        data: {
          key: {
            remoteJid: '34600111222@s.whatsapp.net',
            id: 'msg-during-handoff',
            fromMe: false,
          },
          pushName: 'Juan',
          message: { conversation: 'Ok gracias' },
        },
      });

      // Should NOT reset handoff
      expect(prisma.whatsAppConversation.update).not.toHaveBeenCalled();
    });
  });
});
