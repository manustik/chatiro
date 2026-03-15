import {
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  ForbiddenException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';

@Controller('tenant/:tenantId/whatsapp')
@UseGuards(SupabaseGuard)
export class WhatsAppBffController {
  private readonly logger = new Logger(WhatsAppBffController.name);
  private readonly platformUrl: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  private async verifyOwnership(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant) throw new ForbiddenException('Tenant not found or not owned');
  }

  @Get('connect')
  async getQrCode(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const res = await fetch(
      `${this.platformUrl}/api/v1/whatsapp/connect/${tenantId}/qr`,
    );
    if (!res.ok) {
      this.logger.error(`Platform QR error: ${res.status}`);
      throw new Error('Failed to get QR code');
    }

    return res.json();
  }

  @Get('status')
  async getStatus(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const res = await fetch(
      `${this.platformUrl}/api/v1/whatsapp/connect/${tenantId}/status`,
    );
    if (!res.ok) {
      this.logger.error(`Platform status error: ${res.status}`);
      throw new Error('Failed to get connection status');
    }

    return res.json();
  }

  @Delete('disconnect')
  async disconnect(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const res = await fetch(
      `${this.platformUrl}/api/v1/whatsapp/connect/${tenantId}`,
      { method: 'DELETE' },
    );
    if (!res.ok) {
      this.logger.error(`Platform disconnect error: ${res.status}`);
      throw new Error('Failed to disconnect WhatsApp');
    }

    return res.json();
  }
}
