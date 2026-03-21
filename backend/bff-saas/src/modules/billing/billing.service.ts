import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { Plan } from '@prisma/client';
import Stripe from 'stripe';

const PLAN_MESSAGES: Record<string, number> = {
  STARTER: 1000,
  PROFESSIONAL: 5000,
  ENTERPRISE: 25000,
};

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripe: Stripe | null = null;
  private readonly priceMap: Record<string, string> = {};

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY');
    if (key) {
      this.stripe = new Stripe(key);
      this.priceMap = {
        STARTER: this.config.get('STRIPE_PRICE_STARTER') || '',
        PROFESSIONAL: this.config.get('STRIPE_PRICE_PROFESSIONAL') || '',
        ENTERPRISE: this.config.get('STRIPE_PRICE_ENTERPRISE') || '',
      };
    }
  }

  isConfigured(): boolean {
    return this.stripe !== null;
  }

  async getSubscriptionStatus(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { plan: true, stripeCustomerId: true, stripeSubscriptionId: true, status: true },
    });

    if (!tenant) return null;

    let subscription: any = null;
    if (this.stripe && tenant.stripeSubscriptionId) {
      try {
        subscription = await this.stripe.subscriptions.retrieve(tenant.stripeSubscriptionId);
      } catch (err) {
        this.logger.warn(`Failed to retrieve subscription: ${err}`);
      }
    }

    return {
      configured: this.isConfigured(),
      plan: tenant.plan,
      status: tenant.status,
      subscription: subscription
        ? {
            id: subscription.id,
            status: subscription.status,
            currentPeriodEnd: subscription.current_period_end,
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
          }
        : null,
    };
  }

  async createCheckoutSession(
    tenantId: string,
    plan: string,
    successUrl: string,
    cancelUrl: string,
  ): Promise<string> {
    if (!this.stripe) throw new Error('Stripe not configured');

    const priceId = this.priceMap[plan];
    if (!priceId) throw new Error(`No price configured for plan: ${plan}`);

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { stripeCustomerId: true, name: true, ownerId: true },
    });
    if (!tenant) throw new Error('Tenant not found');

    let customerId = tenant.stripeCustomerId;
    if (!customerId) {
      const customer = await this.stripe.customers.create({
        metadata: { tenantId },
        name: tenant.name,
      });
      customerId = customer.id;
      await this.prisma.tenant.update({
        where: { id: tenantId },
        data: { stripeCustomerId: customerId },
      });
    }

    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { tenantId, plan },
    });

    return session.url!;
  }

  async createPortalSession(tenantId: string, returnUrl: string): Promise<string> {
    if (!this.stripe) throw new Error('Stripe not configured');

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { stripeCustomerId: true },
    });
    if (!tenant?.stripeCustomerId) throw new Error('No Stripe customer found');

    const session = await this.stripe.billingPortal.sessions.create({
      customer: tenant.stripeCustomerId,
      return_url: returnUrl,
    });

    return session.url;
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    if (!this.stripe) return;

    const webhookSecret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      this.logger.warn('STRIPE_WEBHOOK_SECRET not set');
      return;
    }

    let event: Stripe.Event;
    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err}`);
      throw err;
    }

    this.logger.log(`Stripe event: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const tenantId = session.metadata?.tenantId;
        const plan = session.metadata?.plan as Plan | undefined;
        if (tenantId && plan) {
          await this.prisma.tenant.update({
            where: { id: tenantId },
            data: {
              plan,
              stripeCustomerId: session.customer as string,
              stripeSubscriptionId: session.subscription as string,
              messagesPerMonth: PLAN_MESSAGES[plan] || 1000,
              status: 'ACTIVE',
            },
          });
          this.logger.log(`Tenant ${tenantId} upgraded to ${plan}`);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const tenant = await this.prisma.tenant.findFirst({
          where: { stripeSubscriptionId: subscription.id },
        });
        if (tenant) {
          const priceId = subscription.items.data[0]?.price.id;
          const plan = Object.entries(this.priceMap).find(([, id]) => id === priceId)?.[0] as Plan | undefined;
          if (plan) {
            await this.prisma.tenant.update({
              where: { id: tenant.id },
              data: {
                plan,
                messagesPerMonth: PLAN_MESSAGES[plan] || tenant.messagesPerMonth,
              },
            });
          }
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const tenant = await this.prisma.tenant.findFirst({
          where: { stripeSubscriptionId: subscription.id },
        });
        if (tenant) {
          await this.prisma.tenant.update({
            where: { id: tenant.id },
            data: {
              plan: 'FREE_TRIAL',
              messagesPerMonth: 100,
              stripeSubscriptionId: null,
            },
          });
          this.logger.log(`Tenant ${tenant.id} downgraded to FREE_TRIAL`);
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = (invoice as any).subscription as string;
        if (subscriptionId) {
          const tenant = await this.prisma.tenant.findFirst({
            where: { stripeSubscriptionId: subscriptionId },
          });
          if (tenant) {
            await this.prisma.tenant.update({
              where: { id: tenant.id },
              data: { status: 'SUSPENDED' },
            });
            this.logger.warn(`Tenant ${tenant.id} suspended due to payment failure`);
          }
        }
        break;
      }
    }
  }
}
