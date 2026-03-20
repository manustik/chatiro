import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BillingService } from './billing.service';
import { PrismaService } from '../../prisma';

describe('BillingService', () => {
  let service: BillingService;
  let prisma: jest.Mocked<PrismaService>;

  const tenantId = 'tenant-1';

  describe('when Stripe is NOT configured', () => {
    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          BillingService,
          {
            provide: PrismaService,
            useValue: {
              tenant: { findUnique: jest.fn(), findFirst: jest.fn(), update: jest.fn() },
            },
          },
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn(() => undefined),
            },
          },
        ],
      }).compile();

      service = module.get<BillingService>(BillingService);
      prisma = module.get(PrismaService);
    });

    it('should return false for isConfigured', () => {
      expect(service.isConfigured()).toBe(false);
    });

    it('should return configured: false in getSubscriptionStatus', async () => {
      (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
        plan: 'FREE_TRIAL',
        stripeCustomerId: null,
        stripeSubscriptionId: null,
        status: 'ACTIVE',
      });

      const result = await service.getSubscriptionStatus(tenantId);
      expect(result?.configured).toBe(false);
      expect(result?.subscription).toBeNull();
    });

    it('should throw when creating checkout session', async () => {
      await expect(
        service.createCheckoutSession(tenantId, 'STARTER', 'http://ok', 'http://cancel'),
      ).rejects.toThrow('Stripe not configured');
    });

    it('should throw when creating portal session', async () => {
      await expect(
        service.createPortalSession(tenantId, 'http://return'),
      ).rejects.toThrow('Stripe not configured');
    });

    it('handleWebhook should be a no-op', async () => {
      await expect(
        service.handleWebhook(Buffer.from('test'), 'sig'),
      ).resolves.toBeUndefined();
    });
  });
});
