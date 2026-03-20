import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { InboxController } from './inbox.controller';
import { PrismaService } from '../../prisma';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('InboxController', () => {
  let controller: InboxController;
  let prisma: jest.Mocked<PrismaService>;

  const userId = 'user-1';
  const tenantId = 'tenant-1';
  const tenant = {
    id: tenantId,
    ownerId: userId,
    slug: 'test-shop',
    whatsappInstanceId: 'saas-test-shop',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InboxController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            tenant: { findFirst: jest.fn() },
            whatsAppConversation: {
              findMany: jest.fn(),
              findFirst: jest.fn(),
              update: jest.fn(),
            },
            whatsAppMessageLog: {
              findMany: jest.fn(),
              create: jest.fn(),
            },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(() => 'http://localhost:3010'),
          },
        },
      ],
    }).compile();

    controller = module.get<InboxController>(InboxController);
    prisma = module.get(PrismaService);
    mockFetch.mockReset();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('verifyOwnership', () => {
    it('should throw ForbiddenException if tenant not owned', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(null);

      await expect(
        controller.getConversations(tenantId, 'other-user'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('getConversations', () => {
    it('should return serialized conversations with BigInt → string', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findMany as jest.Mock).mockResolvedValue([
        {
          id: BigInt(1),
          tenantId,
          phoneNumber: '34600111222',
          contactName: 'Juan',
          status: 'open',
          messages: [
            {
              id: BigInt(100),
              conversationId: BigInt(1),
              content: 'Hola',
              createdAt: new Date(),
            },
          ],
        },
      ]);

      const result = await controller.getConversations(tenantId, userId);

      expect(result.conversations).toHaveLength(1);
      expect(result.conversations[0].id).toBe('1');
      expect(result.conversations[0].lastMessage.id).toBe('100');
      expect(result.conversations[0].messages).toBeUndefined();
    });
  });

  describe('getMessages', () => {
    it('should return messages and reset unreadCount', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findFirst as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        tenantId,
        phoneNumber: '34600111222',
      });
      (prisma.whatsAppMessageLog.findMany as jest.Mock).mockResolvedValue([
        {
          id: BigInt(10),
          conversationId: BigInt(1),
          content: 'Hola',
          direction: 'incoming',
        },
      ]);
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({});

      const result = await controller.getMessages(tenantId, '1', userId);

      expect(result.messages[0].id).toBe('10');
      expect(result.messages[0].conversationId).toBe('1');

      // Should reset unread count
      expect(prisma.whatsAppConversation.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: { unreadCount: 0 },
      });
    });
  });

  describe('sendMessage', () => {
    it('should send via Platform and persist message', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findFirst as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        tenantId,
        phoneNumber: '34600111222',
      });
      mockFetch.mockResolvedValue({ ok: true });
      (prisma.whatsAppMessageLog.create as jest.Mock).mockResolvedValue({
        id: BigInt(50),
        conversationId: BigInt(1),
        content: 'Respuesta manual',
        direction: 'outgoing',
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({});

      const result = await controller.sendMessage(tenantId, '1', userId, {
        message: 'Respuesta manual',
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3010/api/v1/whatsapp/send',
        expect.objectContaining({ method: 'POST' }),
      );
      expect(prisma.whatsAppMessageLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          direction: 'outgoing',
          content: 'Respuesta manual',
          aiResponse: false,
        }),
      });
      expect(result.message.id).toBe('50');
    });

    it('should throw if WhatsApp not connected', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue({
        ...tenant,
        whatsappInstanceId: null,
      });
      (prisma.whatsAppConversation.findFirst as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        tenantId,
        phoneNumber: '34600111222',
      });

      await expect(
        controller.sendMessage(tenantId, '1', userId, { message: 'Test' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('toggleBot', () => {
    it('should toggle handedOffToAgent', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findFirst as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        tenantId,
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        handedOffToAgent: true,
      });

      const result = await controller.toggleBot(tenantId, '1', userId, {
        botActive: false,
      });

      expect(prisma.whatsAppConversation.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: {
          handedOffToAgent: true,
          lastAgentResponseAt: expect.any(Date),
        },
      });
      expect(result.conversation.id).toBe('1');
    });
  });

  describe('updateStatus', () => {
    it('should update with valid status', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findFirst as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        tenantId,
      });
      (prisma.whatsAppConversation.update as jest.Mock).mockResolvedValue({
        id: BigInt(1),
        status: 'closed',
      });

      const result = await controller.updateStatus(tenantId, '1', userId, {
        status: 'closed',
      });

      expect(prisma.whatsAppConversation.update).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        data: { status: 'closed' },
      });
      expect(result.conversation.id).toBe('1');
    });

    it('should reject invalid status', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);

      await expect(
        controller.updateStatus(tenantId, '1', userId, { status: 'invalid' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
