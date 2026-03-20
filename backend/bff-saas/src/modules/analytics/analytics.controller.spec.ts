import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException } from '@nestjs/common';
import { AnalyticsController } from './analytics.controller';
import { PrismaService } from '../../prisma';
import { SupabaseGuard } from '../auth';

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  let prisma: jest.Mocked<PrismaService>;

  const userId = 'user-1';
  const tenantId = 'tenant-1';
  const tenant = { id: tenantId, ownerId: userId, plan: 'STARTER' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        {
          provide: PrismaService,
          useValue: {
            tenant: { findFirst: jest.fn() },
            whatsAppConversation: { findMany: jest.fn(), count: jest.fn() },
            whatsAppMessageLog: { findMany: jest.fn() },
          },
        },
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(() => 'http://localhost'),
          },
        },
      ],
    })
      .overrideGuard(SupabaseGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
    prisma = module.get(PrismaService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getOverview', () => {
    it('should throw if free trial', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue({ ...tenant, plan: 'FREE_TRIAL' });

      await expect(controller.getOverview(tenantId, userId)).rejects.toThrow(ForbiddenException);
    });

    it('should return zeros when no conversations', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);
      (prisma.whatsAppConversation.findMany as jest.Mock).mockResolvedValue([]);

      const result = await controller.getOverview(tenantId, userId);

      expect(result.totalMessages).toBe(0);
      expect(result.resolutionRate).toBe(0);
      expect(result.avgResponseTimeSec).toBe(0);
      expect(result.handoffCount).toBe(0);
    });

    it('should compute resolution rate correctly', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);

      const convId1 = BigInt(1);
      const convId2 = BigInt(2);

      // First call: get conversation IDs
      (prisma.whatsAppConversation.findMany as jest.Mock)
        .mockResolvedValueOnce([{ id: convId1 }, { id: convId2 }])
        // Second call: get conversations with handoff info
        .mockResolvedValueOnce([
          { id: convId1, handedOffToAgent: false },
          { id: convId2, handedOffToAgent: true },
        ]);

      const now = new Date();
      (prisma.whatsAppMessageLog.findMany as jest.Mock).mockResolvedValue([
        { conversationId: convId1, direction: 'incoming', aiResponse: false, toolUsed: null, intent: null, createdAt: now },
        { conversationId: convId1, direction: 'outgoing', aiResponse: true, toolUsed: null, intent: 'general_conversation', createdAt: new Date(now.getTime() + 2000) },
        { conversationId: convId2, direction: 'incoming', aiResponse: false, toolUsed: null, intent: null, createdAt: now },
      ]);
      (prisma.whatsAppConversation.count as jest.Mock).mockResolvedValue(2);

      const result = await controller.getOverview(tenantId, userId);

      // 2 active conversations, 1 handed off → 50% resolution
      expect(result.resolutionRate).toBe(50);
      expect(result.handoffCount).toBe(1);
    });

    it('should compute avg response time correctly', async () => {
      (prisma.tenant.findFirst as jest.Mock).mockResolvedValue(tenant);

      const convId = BigInt(1);
      (prisma.whatsAppConversation.findMany as jest.Mock)
        .mockResolvedValueOnce([{ id: convId }])
        .mockResolvedValueOnce([{ id: convId, handedOffToAgent: false }]);

      const t0 = new Date('2026-03-20T10:00:00Z');
      const t1 = new Date('2026-03-20T10:00:03Z'); // 3 seconds later
      const t2 = new Date('2026-03-20T10:00:10Z');
      const t3 = new Date('2026-03-20T10:00:15Z'); // 5 seconds later

      (prisma.whatsAppMessageLog.findMany as jest.Mock).mockResolvedValue([
        { conversationId: convId, direction: 'incoming', aiResponse: false, toolUsed: null, intent: null, createdAt: t0 },
        { conversationId: convId, direction: 'outgoing', aiResponse: true, toolUsed: null, intent: null, createdAt: t1 },
        { conversationId: convId, direction: 'incoming', aiResponse: false, toolUsed: null, intent: null, createdAt: t2 },
        { conversationId: convId, direction: 'outgoing', aiResponse: true, toolUsed: null, intent: null, createdAt: t3 },
      ]);
      (prisma.whatsAppConversation.count as jest.Mock).mockResolvedValue(1);

      const result = await controller.getOverview(tenantId, userId);

      // Avg of 3s and 5s = 4s
      expect(result.avgResponseTimeSec).toBe(4);
    });
  });
});
