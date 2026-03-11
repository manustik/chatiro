import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { EvolutionService } from '../evolution';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly platformUrl: string;

  // Track messageIds sent by the bot to avoid interpreting them as agent handoff
  private readonly botSentMessages = new Set<string>();
  private readonly botSentMaxAge = 60_000; // cleanup after 60s

  constructor(
    private prisma: PrismaService,
    private evolution: EvolutionService,
    private config: ConfigService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  async provisionInstance(tenantId: string): Promise<string> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const instanceName = `saas-${tenant.slug}`;
    const webhookUrl = `${this.platformUrl}/api/v1/whatsapp/webhook/${tenant.slug}`;

    this.logger.log(
      `Provisioning WhatsApp instance "${instanceName}" for tenant ${tenant.slug}`,
    );

    await this.evolution.createInstance(instanceName, webhookUrl);

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { whatsappInstanceId: instanceName },
    });

    return instanceName;
  }

  async getQrCode(tenantId: string): Promise<{ qrCode: string }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    let instanceName = tenant.whatsappInstanceId;
    if (!instanceName) {
      instanceName = await this.provisionInstance(tenantId);
    }

    const qr = await this.evolution.getQrCode(instanceName);
    return { qrCode: qr.base64 };
  }

  async getConnectionStatus(tenantId: string): Promise<{
    status: 'disconnected' | 'connecting' | 'connected';
    phoneNumber?: string;
  }> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    if (!tenant.whatsappInstanceId) {
      return { status: 'disconnected' };
    }

    const state = await this.evolution.getConnectionState(
      tenant.whatsappInstanceId,
    );

    if (state.state === 'open' && !tenant.whatsappConnected) {
      // First time connected — save phone number
      try {
        const info = await this.evolution.fetchInstance(
          tenant.whatsappInstanceId,
        );
        const phone = Array.isArray(info)
          ? info[0]?.instance?.owner
          : info?.instance?.owner;

        await this.prisma.tenant.update({
          where: { id: tenantId },
          data: {
            whatsappConnected: true,
            whatsappPhoneNumber: phone || null,
          },
        });

        return { status: 'connected', phoneNumber: phone };
      } catch (e) {
        this.logger.warn('Could not fetch phone number', e);
      }
    }

    const statusMap: Record<string, 'connected' | 'disconnected' | 'connecting'> = {
      open: 'connected',
      close: 'disconnected',
      connecting: 'connecting',
    };

    return {
      status: statusMap[state.state] ?? 'disconnected',
      phoneNumber: tenant.whatsappPhoneNumber ?? undefined,
    };
  }

  async sendMessage(
    instanceName: string,
    to: string,
    text: string,
  ): Promise<void> {
    const result = await this.evolution.sendText(instanceName, to, text);

    // Track the messageId so the webhook ignores the fromMe echo
    const sentId = result?.key?.id;
    if (sentId) {
      this.botSentMessages.add(sentId);
      setTimeout(() => this.botSentMessages.delete(sentId), this.botSentMaxAge);
    }
  }

  isBotSentMessage(messageId: string): boolean {
    return this.botSentMessages.has(messageId);
  }

  async handleConnectionUpdate(
    tenantSlug: string,
    data: { state: string },
  ): Promise<void> {
    if (data.state === 'close') {
      this.logger.warn(`WhatsApp disconnected for tenant ${tenantSlug}`);
      await this.prisma.tenant.update({
        where: { slug: tenantSlug },
        data: { whatsappConnected: false },
      });
    } else if (data.state === 'open') {
      await this.prisma.tenant.update({
        where: { slug: tenantSlug },
        data: { whatsappConnected: true },
      });
    }
  }
}
