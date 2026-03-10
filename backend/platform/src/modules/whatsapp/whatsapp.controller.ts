import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { WhatsAppService } from './whatsapp.service';

@Controller('whatsapp')
export class WhatsAppController {
  private readonly logger = new Logger(WhatsAppController.name);
  private readonly botEngineUrl: string;

  constructor(
    private whatsappService: WhatsAppService,
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.botEngineUrl = this.config.getOrThrow('BOT_ENGINE_URL');
  }

  /**
   * Webhook endpoint called by Evolution API for each tenant.
   * Receives MESSAGES_UPSERT and CONNECTION_UPDATE events.
   */
  @Post('webhook/:tenantSlug')
  async handleWebhook(
    @Param('tenantSlug') tenantSlug: string,
    @Body() body: any,
  ) {
    const event = body.event;

    if (event === 'connection.update') {
      await this.whatsappService.handleConnectionUpdate(tenantSlug, body.data);
      return { ok: true };
    }

    if (event !== 'messages.upsert') {
      return { ok: true, ignored: true };
    }

    const message = body.data;

    // Skip group messages, status broadcasts, and messages from the bot itself
    if (
      message.key?.remoteJid?.endsWith('@g.us') ||
      message.key?.remoteJid === 'status@broadcast' ||
      message.key?.fromMe
    ) {
      return { ok: true, ignored: true };
    }

    // Find tenant
    const tenant = await this.prisma.tenant.findUnique({
      where: { slug: tenantSlug },
    });

    if (!tenant || tenant.status !== 'ACTIVE') {
      this.logger.warn(`Webhook for inactive/unknown tenant: ${tenantSlug}`);
      return { ok: false, reason: 'tenant_inactive' };
    }

    // Check message limit
    if (tenant.messagesUsed >= tenant.messagesPerMonth) {
      this.logger.warn(`Message limit reached for tenant: ${tenantSlug}`);
      return { ok: false, reason: 'limit_reached' };
    }

    // Extract message content
    const from = message.key?.remoteJid?.replace('@s.whatsapp.net', '') ?? '';
    const messageId = message.key?.id ?? '';
    const pushName = message.pushName ?? '';

    const textContent =
      message.message?.conversation ||
      message.message?.extendedTextMessage?.text ||
      '';

    if (!textContent) {
      // Non-text messages (audio, image, etc.) — skip for now
      return { ok: true, ignored: true, reason: 'non_text' };
    }

    // Deduplication check
    const existingMsg = await this.prisma.whatsAppMessageLog.findUnique({
      where: { messageId },
    });
    if (existingMsg) {
      return { ok: true, ignored: true, reason: 'duplicate' };
    }

    // Persist conversation + message
    const conversation = await this.prisma.whatsAppConversation.upsert({
      where: {
        tenantId_phoneNumber: { tenantId: tenant.id, phoneNumber: from },
      },
      update: { lastMessageAt: new Date() },
      create: {
        tenantId: tenant.id,
        phoneNumber: from,
        lastMessageAt: new Date(),
      },
    });

    await this.prisma.whatsAppMessageLog.create({
      data: {
        conversationId: conversation.id,
        messageId,
        direction: 'incoming',
        content: textContent,
        messageType: 'text',
      },
    });

    // Increment usage counter
    await this.prisma.tenant.update({
      where: { id: tenant.id },
      data: { messagesUsed: { increment: 1 } },
    });

    // Forward to Bot Engine
    try {
      const res = await fetch(
        `${this.botEngineUrl}/api/v1/chat/whatsapp/webhook`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-tenant-id': tenant.id,
          },
          body: JSON.stringify({
            tenantId: tenant.id,
            from,
            message: textContent,
            messageId,
            pushName,
            conversationId: conversation.id.toString(),
          }),
        },
      );

      if (!res.ok) {
        this.logger.error(
          `Bot Engine responded ${res.status}: ${await res.text()}`,
        );
      }
    } catch (err) {
      this.logger.error('Failed to forward to Bot Engine', err);
    }

    return { ok: true };
  }

  /**
   * Internal endpoint: send a WhatsApp message via Evolution API.
   * Called by Bot Engine.
   */
  @Post('send')
  async sendMessage(
    @Body() body: { instanceName: string; to: string; text: string },
  ) {
    const { instanceName, to, text } = body;

    if (!instanceName || !to || !text) {
      return { ok: false, reason: 'missing_fields' };
    }

    try {
      await this.whatsappService.sendMessage(instanceName, to, text);
      return { ok: true };
    } catch (err) {
      this.logger.error(`Failed to send message via ${instanceName}`, err);
      return { ok: false, reason: 'send_failed' };
    }
  }

  /**
   * Internal endpoint: get QR code for a tenant.
   * Called by BFF-SaaS.
   */
  @Get('connect/:tenantId/qr')
  async getQrCode(@Param('tenantId') tenantId: string) {
    return this.whatsappService.getQrCode(tenantId);
  }

  /**
   * Internal endpoint: get connection status for a tenant.
   * Called by BFF-SaaS.
   */
  @Get('connect/:tenantId/status')
  async getConnectionStatus(@Param('tenantId') tenantId: string) {
    return this.whatsappService.getConnectionStatus(tenantId);
  }
}
