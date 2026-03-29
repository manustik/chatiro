import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { EvolutionService } from '../evolution';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly platformUrl: string;
  private readonly webhookUrl: string;

  // Track messageIds sent by the bot to avoid interpreting them as agent handoff
  private readonly botSentMessages = new Set<string>();
  private readonly botSentMaxAge = 60_000; // cleanup after 60s

  constructor(
    private prisma: PrismaService,
    private evolution: EvolutionService,
    private config: ConfigService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
    this.webhookUrl =
      this.config.get('PLATFORM_WEBHOOK_URL') || this.platformUrl;
  }

  async provisionInstance(tenantId: string): Promise<string> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    const instanceName = `saas-${tenant.slug}`;
    const webhookUrl = `${this.webhookUrl}/api/v1/whatsapp/webhook/${tenant.slug}`;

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

    // If instance exists, check if it has a stale session (disconnected from phone).
    // In that case, delete and recreate to avoid "can't link new devices" error.
    if (instanceName) {
      let needsRecreate = false;

      try {
        const state = await this.evolution.getConnectionState(instanceName);
        if (state.state === 'close') {
          this.logger.warn(
            `Instance "${instanceName}" has stale session (state=close), recreating`,
          );
          needsRecreate = true;
        }
      } catch {
        // Instance might not exist in Evolution anymore
        needsRecreate = true;
      }

      if (needsRecreate) {
        try {
          await this.evolution.deleteInstance(instanceName);
        } catch {
          // Already gone
        }
        await this.prisma.tenant.update({
          where: { id: tenantId },
          data: {
            whatsappInstanceId: null,
            whatsappConnected: false,
            whatsappPhoneNumber: null,
          },
        });
        instanceName = null;
      }
    }

    if (!instanceName) {
      instanceName = await this.provisionInstance(tenantId);
    }

    let qr = await this.evolution.getQrCode(instanceName);

    // Fallback: if no QR returned even after fresh instance, recreate once more
    if (!qr.base64) {
      this.logger.warn(`No QR for "${instanceName}", recreating instance`);
      try {
        await this.evolution.deleteInstance(instanceName);
      } catch {
        // Instance might not exist anymore
      }
      await this.prisma.tenant.update({
        where: { id: tenantId },
        data: {
          whatsappInstanceId: null,
          whatsappConnected: false,
          whatsappPhoneNumber: null,
        },
      });
      instanceName = await this.provisionInstance(tenantId);
      qr = await this.evolution.getQrCode(instanceName);
    }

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

    // Try to get live state from Evolution, but fall back to DB on failure
    let liveState: string | null = null;
    try {
      const state = await this.evolution.getConnectionState(
        tenant.whatsappInstanceId,
      );
      liveState = state.state;
    } catch (e) {
      this.logger.warn(
        `Could not reach Evolution for ${tenant.whatsappInstanceId}, using DB state`,
      );
    }

    // If Evolution is unreachable, trust the DB
    if (liveState === null) {
      return {
        status: tenant.whatsappConnected ? 'connected' : 'disconnected',
        phoneNumber: tenant.whatsappPhoneNumber ?? undefined,
      };
    }

    // Sync DB if Evolution says connected but DB doesn't know yet
    if (liveState === 'open' && !tenant.whatsappConnected) {
      try {
        const info = await this.evolution.fetchInstance(
          tenant.whatsappInstanceId,
        );
        const raw = Array.isArray(info) ? info[0] : info;
        const ownerJid = raw?.ownerJid || raw?.instance?.owner || '';
        const phone = ownerJid.replace(/@s\.whatsapp\.net$/, '');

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

    // Sync DB if Evolution says disconnected but DB still says connected
    if (liveState === 'close' && tenant.whatsappConnected) {
      await this.prisma.tenant.update({
        where: { id: tenantId },
        data: { whatsappConnected: false },
      });
    }

    const statusMap: Record<
      string,
      'connected' | 'disconnected' | 'connecting'
    > = {
      open: 'connected',
      close: 'disconnected',
      connecting: 'connecting',
    };

    return {
      status: statusMap[liveState] ?? 'disconnected',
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

  /**
   * Disconnect: deletes the instance to ensure a clean session.
   * Used when the user wants to change their phone number.
   * A fresh instance is created on the next QR request.
   */
  async disconnectInstance(tenantId: string): Promise<void> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    if (!tenant.whatsappInstanceId) {
      return;
    }

    try {
      await this.evolution.deleteInstance(tenant.whatsappInstanceId);
    } catch {
      // Instance might already be gone
    }

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        whatsappInstanceId: null,
        whatsappConnected: false,
        whatsappPhoneNumber: null,
      },
    });

    this.logger.log(`WhatsApp disconnected for tenant ${tenantId}`);
  }

  /**
   * Full deprovision: deletes the Evolution instance and cleans up.
   * Used when a tenant closes their account or subscription is cancelled.
   */
  async deprovisionInstance(tenantId: string): Promise<void> {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');

    if (tenant.whatsappInstanceId) {
      try {
        await this.evolution.deleteInstance(tenant.whatsappInstanceId);
      } catch {
        this.logger.warn(
          `Could not delete instance ${tenant.whatsappInstanceId}`,
        );
      }
    }

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        whatsappInstanceId: null,
        whatsappConnected: false,
        whatsappPhoneNumber: null,
      },
    });

    this.logger.log(`WhatsApp deprovisioned for tenant ${tenantId}`);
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
        data: { whatsappConnected: true, status: 'ACTIVE' },
      });
    }
  }
}
