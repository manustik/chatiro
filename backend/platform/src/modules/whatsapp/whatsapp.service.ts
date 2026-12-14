import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { fetchWithTimeout } from '@chatiro/utils';

const GRAPH_API_URL = 'https://graph.facebook.com/v21.0';

@Injectable()
export class WhatsAppService {
  private readonly logger = new Logger(WhatsAppService.name);
  private readonly metaAppId: string;
  private readonly metaAppSecret: string;
  private readonly systemToken: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.metaAppId = this.config.get('META_APP_ID') || '';
    this.metaAppSecret = this.config.get('META_APP_SECRET') || '';
    this.systemToken = this.config.get('META_SYSTEM_TOKEN') || '';
  }

  /**
   * Exchange the authorization code from Embedded Signup for access token,
   * then extract WABA ID and phone number ID.
   */
  async connectViaEmbeddedSignup(tenantId: string, code: string): Promise<any> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    // 1. Exchange code for token
    const tokenRes = await fetchWithTimeout(
      `${GRAPH_API_URL}/oauth/access_token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: this.metaAppId,
          client_secret: this.metaAppSecret,
          code,
        }).toString(),
        timeout: 15000,
      },
    );
    if (!tokenRes.ok) {
      const err = await tokenRes.text();
      this.logger.error(`Token exchange failed: ${err}`);
      throw new BadRequestException('Failed to exchange authorization code');
    }
    const { access_token } = await tokenRes.json() as any;

    // 2. Debug token to get shared WABAs
    const debugRes = await fetchWithTimeout(
      `${GRAPH_API_URL}/debug_token?input_token=${access_token}`,
      { headers: { Authorization: `Bearer ${this.systemToken}` }, timeout: 15000 },
    );
    const debugData = await debugRes.json() as any;

    // Extract WABA ID from granular scopes
    const scopes = debugData.data?.granular_scopes || [];
    const wabaScope = scopes.find((s: any) => s.scope === 'whatsapp_business_management');
    const wabaId = wabaScope?.target_ids?.[0];

    if (!wabaId) throw new BadRequestException('No WhatsApp Business Account found');

    // 3. Get phone numbers for this WABA
    const phonesRes = await fetchWithTimeout(
      `${GRAPH_API_URL}/${wabaId}/phone_numbers`,
      { headers: { Authorization: `Bearer ${this.systemToken}` }, timeout: 15000 },
    );
    const phonesData = await phonesRes.json() as any;
    const phone = phonesData.data?.[0];

    if (!phone) throw new BadRequestException('No phone number found in WABA');

    // 4. Subscribe app to WABA webhooks
    await fetchWithTimeout(
      `${GRAPH_API_URL}/${wabaId}/subscribed_apps`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.systemToken}` },
        timeout: 15000,
      },
    );

    // 5. Save to DB
    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        whatsappProvider: 'META_CLOUD',
        whatsappWabaId: wabaId,
        whatsappPhoneNumberId: phone.id,
        whatsappPhoneNumber: phone.display_phone_number,
        whatsappConnected: true,
        whatsappAccessToken: access_token,
        status: 'ACTIVE',
      },
    });

    this.logger.log(`WhatsApp Cloud API connected for tenant ${tenantId}: ${phone.display_phone_number}`);

    return {
      phoneNumber: phone.display_phone_number,
      wabaId,
      phoneNumberId: phone.id,
    };
  }

  /**
   * Get connection status (simpler than Evolution — always connected once set up)
   */
  async getConnectionStatus(tenantId: string): Promise<{
    status: 'disconnected' | 'connected';
    phoneNumber?: string;
  }> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    if (!tenant.whatsappPhoneNumberId || !tenant.whatsappConnected) {
      return { status: 'disconnected' };
    }

    return {
      status: 'connected',
      phoneNumber: tenant.whatsappPhoneNumber ?? undefined,
    };
  }

  /**
   * Send a text message via Meta Cloud API.
   * Called by bot-engine and inbox.
   */
  async sendMessage(tenantId: string, to: string, text: string): Promise<void> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant?.whatsappPhoneNumberId) {
      this.logger.warn(`No Cloud API phone for tenant ${tenantId}`);
      return;
    }

    // Clean phone number (remove @s.whatsapp.net if present)
    const cleanPhone = to.replace(/@s\.whatsapp\.net$/, '');

    const res = await fetchWithTimeout(
      `${GRAPH_API_URL}/${tenant.whatsappPhoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.systemToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: cleanPhone,
          type: 'text',
          text: { body: text },
        }),
        timeout: 15000,
      },
    );

    if (!res.ok) {
      const err = await res.text();
      this.logger.error(`Cloud API send failed: ${res.status} ${err}`);
    }
  }

  /**
   * Disconnect WhatsApp (unsubscribe webhooks, clear DB fields)
   */
  async disconnect(tenantId: string): Promise<void> {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    // Unsubscribe from WABA webhooks if possible
    if (tenant.whatsappWabaId) {
      try {
        await fetchWithTimeout(
          `${GRAPH_API_URL}/${tenant.whatsappWabaId}/subscribed_apps`,
          {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${this.systemToken}` },
            timeout: 10000,
          },
        );
      } catch {
        // Best effort
      }
    }

    await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        whatsappConnected: false,
        whatsappPhoneNumberId: null,
        whatsappPhoneNumber: null,
        whatsappWabaId: null,
        whatsappAccessToken: null,
      },
    });

    this.logger.log(`WhatsApp disconnected for tenant ${tenantId}`);
  }
}
