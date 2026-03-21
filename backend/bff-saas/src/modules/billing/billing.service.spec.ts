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

  describe('when Stripe IS configured', () => {
    let mockStripe: any;

    beforeEach(async () => {
      mockStripe = {
        customers: {
          create: jest.fn(),
        },
        checkout: {
          sessions: {
            create: jest.fn(),
          },
        },
        subscriptions: {
          retrieve: jest.fn(),
        },
        billingPortal: {
          sessions: {
            create: jest.fn(),
          },
        },
        webhooks: {
          constructEvent: jest.fn(),
        },
      };

      const configValues: Record<string, string> = {
        STRIPE_SECRET_KEY: 'sk_test_123',
        STRIPE_WEBHOOK_SECRET: 'whsec_123',
        STRIPE_PRICE_STARTER: 'price_starter',
        STRIPE_PRICE_PROFESSIONAL: 'price_pro',
        STRIPE_PRICE_ENTERPRISE: 'price_ent',
      };

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          BillingService,
          {
            provide: PrismaService,
            useValue: {
              tenant: {
                findUnique: jest.fn(),
                findFirst: jest.fn(),
                update: jest.fn(),
              },
            },
          },
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn((key: string) => configValues[key]),
            },
          },
        ],
      }).compile();

      service = module.get<BillingService>(BillingService);
      prisma = module.get(PrismaService);

      // Inject mock Stripe instance
      (service as any).stripe = mockStripe;
    });

    it('should return true for isConfigured', () => {
      expect(service.isConfigured()).toBe(true);
    });

    describe('createCheckoutSession', () => {
      it('should create customer if none exists then create session', async () => {
        (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
          stripeCustomerId: null,
          name: 'Test Biz',
          ownerId: 'user-1',
        });
        mockStripe.customers.create.mockResolvedValue({ id: 'cus_new' });
        (prisma.tenant.update as jest.Mock).mockResolvedValue({});
        mockStripe.checkout.sessions.create.mockResolvedValue({
          url: 'https://checkout.stripe.com/session_1',
        });

        const url = await service.createCheckoutSession(
          tenantId, 'STARTER', 'http://ok', 'http://cancel',
        );

        expect(mockStripe.customers.create).toHaveBeenCalledWith({
          metadata: { tenantId },
          name: 'Test Biz',
        });
        expect(prisma.tenant.update).toHaveBeenCalledWith({
          where: { id: tenantId },
          data: { stripeCustomerId: 'cus_new' },
        });
        expect(url).toBe('https://checkout.stripe.com/session_1');
      });

      it('should reuse existing customer', async () => {
        (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
          stripeCustomerId: 'cus_existing',
          name: 'Test Biz',
          ownerId: 'user-1',
        });
        mockStripe.checkout.sessions.create.mockResolvedValue({
          url: 'https://checkout.stripe.com/session_2',
        });

        const url = await service.createCheckoutSession(
          tenantId, 'STARTER', 'http://ok', 'http://cancel',
        );

        expect(mockStripe.customers.create).not.toHaveBeenCalled();
        expect(url).toBe('https://checkout.stripe.com/session_2');
      });

      it('should throw if plan has no price', async () => {
        (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
          stripeCustomerId: 'cus_1',
          name: 'Test',
          ownerId: 'user-1',
        });

        await expect(
          service.createCheckoutSession(tenantId, 'UNKNOWN_PLAN', 'http://ok', 'http://cancel'),
        ).rejects.toThrow('No price configured for plan: UNKNOWN_PLAN');
      });
    });

    describe('handleWebhook', () => {
      it('should upgrade tenant on checkout.session.completed', async () => {
        mockStripe.webhooks.constructEvent.mockReturnValue({
          type: 'checkout.session.completed',
          data: {
            object: {
              metadata: { tenantId, plan: 'PROFESSIONAL' },
              customer: 'cus_1',
              subscription: 'sub_1',
            },
          },
        });
        (prisma.tenant.update as jest.Mock).mockResolvedValue({});

        await service.handleWebhook(Buffer.from('body'), 'sig');

        expect(prisma.tenant.update).toHaveBeenCalledWith({
          where: { id: tenantId },
          data: {
            plan: 'PROFESSIONAL',
            stripeCustomerId: 'cus_1',
            stripeSubscriptionId: 'sub_1',
            messagesPerMonth: 5000,
            status: 'ACTIVE',
          },
        });
      });

      it('should downgrade to FREE_TRIAL on subscription deleted', async () => {
        mockStripe.webhooks.constructEvent.mockReturnValue({
          type: 'customer.subscription.deleted',
          data: {
            object: { id: 'sub_1' },
          },
        });
        (prisma.tenant.findFirst as jest.Mock).mockResolvedValue({
          id: tenantId,
          stripeSubscriptionId: 'sub_1',
        });
        (prisma.tenant.update as jest.Mock).mockResolvedValue({});

        await service.handleWebhook(Buffer.from('body'), 'sig');

        expect(prisma.tenant.update).toHaveBeenCalledWith({
          where: { id: tenantId },
          data: {
            plan: 'FREE_TRIAL',
            messagesPerMonth: 100,
            stripeSubscriptionId: null,
          },
        });
      });

      it('should suspend tenant on invoice.payment_failed', async () => {
        mockStripe.webhooks.constructEvent.mockReturnValue({
          type: 'invoice.payment_failed',
          data: {
            object: { subscription: 'sub_1' },
          },
        });
        (prisma.tenant.findFirst as jest.Mock).mockResolvedValue({
          id: tenantId,
          stripeSubscriptionId: 'sub_1',
        });
        (prisma.tenant.update as jest.Mock).mockResolvedValue({});

        await service.handleWebhook(Buffer.from('body'), 'sig');

        expect(prisma.tenant.update).toHaveBeenCalledWith({
          where: { id: tenantId },
          data: { status: 'SUSPENDED' },
        });
      });
    });

    describe('getSubscriptionStatus', () => {
      it('should return null if tenant not found', async () => {
        (prisma.tenant.findUnique as jest.Mock).mockResolvedValue(null);

        const result = await service.getSubscriptionStatus(tenantId);
        expect(result).toBeNull();
      });

      it('should return subscription data when active', async () => {
        (prisma.tenant.findUnique as jest.Mock).mockResolvedValue({
          plan: 'PROFESSIONAL',
          stripeCustomerId: 'cus_1',
          stripeSubscriptionId: 'sub_1',
          status: 'ACTIVE',
        });
        mockStripe.subscriptions.retrieve.mockResolvedValue({
          id: 'sub_1',
          status: 'active',
          current_period_end: 1700000000,
          cancel_at_period_end: false,
        });

        const result = await service.getSubscriptionStatus(tenantId);

        expect(result).toEqual({
          configured: true,
          plan: 'PROFESSIONAL',
          status: 'ACTIVE',
          subscription: {
            id: 'sub_1',
            status: 'active',
            currentPeriodEnd: 1700000000,
            cancelAtPeriodEnd: false,
          },
        });
      });
    });
  });
});
