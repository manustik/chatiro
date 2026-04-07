import { Controller, Delete, Get, Post, Body, Logger, Param, ForbiddenException, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';
import { fetchWithTimeout } from '@chatiro/utils';

@Controller('tenant/:tenantId/whatsapp')
@UseGuards(SupabaseGuard)
export class WhatsAppBffController {
  private readonly logger = new Logger(WhatsAppBffController.name);
  private readonly platformUrl: string;

  constructor(private prisma: PrismaService, private config: ConfigService) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  private async verifyOwnership(tenantId: string, userId: string) {
    const tenant = await this.prisma.tenant.findFirst({ where: { id: tenantId, ownerId: userId } });
    if (!tenant) throw new ForbiddenException('Tenant not found or not owned');
  }

  @Post('connect')
  async connect(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { code: string },
  ) {
    await this.verifyOwnership(tenantId, userId);
    const res = await fetchWithTimeout(`${this.platformUrl}/api/v1/whatsapp/connect/${tenantId}/cloud`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: body.code }),
      timeout: 30000,
    });
    if (!res.ok) {
      const err = await res.text();
      this.logger.error(`Platform connect error: ${res.status} ${err}`);
      throw new Error('Failed to connect WhatsApp');
    }
    return res.json();
  }

  @Get('status')
  async getStatus(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);
    const res = await fetchWithTimeout(`${this.platformUrl}/api/v1/whatsapp/connect/${tenantId}/status`, { timeout: 10000 });
    if (!res.ok) throw new Error('Failed to get connection status');
    return res.json();
  }

  @Delete('disconnect')
  async disconnect(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);
    const res = await fetchWithTimeout(`${this.platformUrl}/api/v1/whatsapp/connect/${tenantId}`, { method: 'DELETE', timeout: 10000 });
    if (!res.ok) throw new Error('Failed to disconnect WhatsApp');
    return res.json();
  }
}
