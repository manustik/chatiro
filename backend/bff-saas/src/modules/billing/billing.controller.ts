import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Headers,
  Req,
  UseGuards,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';
import { BillingService } from './billing.service';

@Controller('billing')
export class BillingController {
  constructor(
    private billing: BillingService,
    private prisma: PrismaService,
  ) {}

  private async verifyOwnership(tenantId: string, userId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant) throw new ForbiddenException('Tenant not found or not owned');
    return tenant;
  }

  @Get('status/:tenantId')
  @UseGuards(SupabaseGuard)
  async getStatus(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    if (!this.billing.isConfigured()) {
      return { configured: false };
    }

    return this.billing.getSubscriptionStatus(tenantId);
  }

  @Post('checkout')
  @UseGuards(SupabaseGuard)
  async createCheckout(
    @CurrentUser('id') userId: string,
    @Body() body: { tenantId: string; plan: string },
  ) {
    if (!body.tenantId || !body.plan) {
      throw new BadRequestException('tenantId and plan are required');
    }

    await this.verifyOwnership(body.tenantId, userId);

    if (!this.billing.isConfigured()) {
      return { configured: false };
    }

    const validPlans = ['STARTER', 'PROFESSIONAL', 'ENTERPRISE'];
    if (!validPlans.includes(body.plan)) {
      throw new BadRequestException('Invalid plan');
    }

    const url = await this.billing.createCheckoutSession(
      body.tenantId,
      body.plan,
      `${process.env.FRONTEND_URL || 'http://localhost:4200'}/settings?checkout=success`,
      `${process.env.FRONTEND_URL || 'http://localhost:4200'}/settings?checkout=cancelled`,
    );

    return { url };
  }

  @Post('portal')
  @UseGuards(SupabaseGuard)
  async createPortal(
    @CurrentUser('id') userId: string,
    @Body() body: { tenantId: string },
  ) {
    if (!body.tenantId) {
      throw new BadRequestException('tenantId is required');
    }

    await this.verifyOwnership(body.tenantId, userId);

    if (!this.billing.isConfigured()) {
      return { configured: false };
    }

    const url = await this.billing.createPortalSession(
      body.tenantId,
      `${process.env.FRONTEND_URL || 'http://localhost:4200'}/settings`,
    );

    return { url };
  }

  @Post('webhook')
  async handleWebhook(
    @Req() req: any,
    @Headers('stripe-signature') signature: string,
  ) {
    if (!signature) {
      throw new BadRequestException('Missing stripe-signature header');
    }

    await this.billing.handleWebhook(req.rawBody, signature);
    return { received: true };
  }
}
