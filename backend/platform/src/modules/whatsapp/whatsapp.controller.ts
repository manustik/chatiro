import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Logger,
  Param,
  Post,
  Query,
  ForbiddenException,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { PrismaService } from '../../prisma';
import { WhatsAppService } from './whatsapp.service';
import { fetchWithTimeout } from '@chatiro/utils';

@Controller('whatsapp')
export class WhatsAppController {
  private readonly logger = new Logger(WhatsAppController.name);
  private readonly botEngineUrl: string;
  private readonly webhookVerifyToken: string;
  private readonly metaAppSecret: string;

  constructor(
    private whatsappService: WhatsAppService,
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.botEngineUrl = this.config.getOrThrow('BOT_ENGINE_URL');
    this.webhookVerifyToken = this.config.get('META_WEBHOOK_VERIFY_TOKEN') || '';
    this.metaAppSecret = this.config.get('META_APP_SECRET') || '';
  }

  /**
   * Meta signs the raw request body with the app secret. Never trust the
   * parsed JSON alone: an unsigned webhook can inject fake messages.
   */
  private verifyMetaSignature(
    rawBody: Buffer | undefined,
    signature: string | undefined,
  ): boolean {
    if (!this.metaAppSecret || !rawBody || !signature) return false;

    const expected = `sha256=${createHmac('sha256', this.metaAppSecret)
      .update(rawBody)
      .digest('hex')}`;
    const receivedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);

    return (
      receivedBuffer.length === expectedBuffer.length &&
      timingSafeEqual(receivedBuffer, expectedBuffer)
    );
  }

  /**
   * Meta webhook verification (GET).
   * Meta sends a challenge to verify the webhook URL.
   */
  @Get('webhook/cloud')
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    if (!this.webhookVerifyToken) {
      throw new ForbiddenException('Webhook verify token not configured');
    }
    if (mode === 'subscribe' && token === this.webhookVerifyToken) {
      this.logger.log('Meta webhook verified');
      return parseInt(challenge);
    }
    throw new ForbiddenException('Invalid verify token');
  }

  /**
   * Meta webhook for incoming messages (POST).
   * Single endpoint for ALL tenants — routes by phone_number_id.
   */
  @Post('webhook/cloud')
  async handleCloudWebhook(
    @Headers('x-hub-signature-256') signature: string | undefined,
    @Req() req: RawBodyRequest<Request>,
    @Body() body: any,
  ) {
    if (!this.verifyMetaSignature(req.rawBody, signature)) {
      throw new UnauthorizedException('Invalid Meta signature');
    }

    // Always return 200 immediately (Meta requires this)
    const entry = body.entry?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;

    if (!value || change.field !== 'messages') {
      return { ok: true };
    }

    const phoneNumberId = value.metadata?.phone_number_id;
    if (!phoneNumberId) return { ok: true };

    // Find tenant by phone number ID
    const tenant = await this.prisma.tenant.findFirst({
      where: { whatsappPhoneNumberId: phoneNumberId },
    });

    if (!tenant || tenant.status !== 'ACTIVE') {
      this.logger.warn(`Cloud webhook for unknown/inactive phone: ${phoneNumberId}`);
      return { ok: true };
    }

    // Process incoming messages
    const messages = value.messages || [];
    for (const message of messages) {
      if (message.type !== 'text') continue; // Only text for now

      const from = message.from; // Phone number like "5491155551234"
      const text = message.text?.body || '';
      const messageId = message.id; // "wamid.HBgL..."
      const contactName = value.contacts?.[0]?.profile?.name || '';

      if (!text || !from) continue;

      // Deduplication
      const existing = await this.prisma.whatsAppMessageLog.findUnique({ where: { messageId } });
      if (existing) continue;

      // Upsert conversation
      const conversation = await this.prisma.whatsAppConversation.upsert({
        where: { tenantId_phoneNumber: { tenantId: tenant.id, phoneNumber: from } },
        update: { lastMessageAt: new Date(), contactName, unreadCount: { increment: 1 } },
        create: { tenantId: tenant.id, phoneNumber: from, lastMessageAt: new Date(), contactName, unreadCount: 1 },
      });

      // Persist incoming message
      await this.prisma.whatsAppMessageLog.create({
        data: { conversationId: conversation.id, messageId, direction: 'incoming', content: text, messageType: 'text' },
      });

      // Check handoff timeout
      if (conversation.handedOffToAgent && conversation.lastAgentResponseAt) {
        const elapsed = Date.now() - conversation.lastAgentResponseAt.getTime();
        if (elapsed > 30 * 60 * 1000) {
          await this.prisma.whatsAppConversation.update({
            where: { id: conversation.id },
            data: { handedOffToAgent: false, lastAgentResponseAt: null },
          });
        }
      }

      // Forward to Bot Engine
      try {
        await fetchWithTimeout(`${this.botEngineUrl}/api/v1/chat/whatsapp/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-tenant-id': tenant.id,
            'x-internal-secret': this.config.get('INTERNAL_API_SECRET') || '',
          },
          body: JSON.stringify({
            tenantId: tenant.id,
            from,
            message: text,
            messageId,
            pushName: contactName,
            conversationId: conversation.id.toString(),
          }),
          timeout: 10000,
        });
      } catch (err) {
        this.logger.error('Failed to forward to Bot Engine', err);
      }
    }

    return { ok: true };
  }

  /**
   * Send message endpoint — called by bot-engine and bff-saas.
   * Accepts tenantId instead of instanceName.
   */
  @Post('send')
  async sendMessage(@Body() body: { tenantId: string; to: string; text: string }) {
    const { tenantId, to, text } = body;
    if (!tenantId || !to || !text) return { ok: false, reason: 'missing_fields' };

    try {
      await this.whatsappService.sendMessage(tenantId, to, text);
      return { ok: true };
    } catch (err) {
      this.logger.error(`Send failed for tenant ${tenantId}`, err);
      return { ok: false, reason: 'send_failed' };
    }
  }

  // ── BFF proxy endpoints ──────────────────────

  @Post('connect/:tenantId/cloud')
  async connectCloud(@Param('tenantId') tenantId: string, @Body() body: { code: string }) {
    return this.whatsappService.connectViaEmbeddedSignup(tenantId, body.code);
  }

  @Get('connect/:tenantId/status')
  async getConnectionStatus(@Param('tenantId') tenantId: string) {
    return this.whatsappService.getConnectionStatus(tenantId);
  }

  @Delete('connect/:tenantId')
  async disconnect(@Param('tenantId') tenantId: string) {
    await this.whatsappService.disconnect(tenantId);
    return { ok: true };
  }
}
