import {
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';

@Controller('tenant/whatsapp')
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

  private async getTenantId(userId: string): Promise<string> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { ownerId: userId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant.id;
  }

  @Get('connect')
  async getQrCode(@CurrentUser('id') userId: string) {
    const tenantId = await this.getTenantId(userId);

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
  async getStatus(@CurrentUser('id') userId: string) {
    const tenantId = await this.getTenantId(userId);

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
  async disconnect(@CurrentUser('id') userId: string) {
    const tenantId = await this.getTenantId(userId);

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
