import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { WhatsAppService } from './whatsapp.service';
import { fetchWithTimeout } from '@chatiro/utils';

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

    // Skip group messages and status broadcasts
    if (
      message.key?.remoteJid?.endsWith('@g.us') ||
      message.key?.remoteJid === 'status@broadcast'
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

    const remoteJid = message.key?.remoteJid ?? '';
    const phoneNumber = remoteJid.replace('@s.whatsapp.net', '');
    const messageId = message.key?.id ?? '';
    const isFromMe = message.key?.fromMe === true;

    const textContent =
      message.message?.conversation ||
      message.message?.extendedTextMessage?.text ||
      '';

    // Handle fromMe — human agent responding from the phone
    if (isFromMe) {
      // Ignore bot's own messages (echoed back by Evolution)
      if (this.whatsappService.isBotSentMessage(messageId)) {
        return { ok: true, ignored: true, reason: 'bot_echo' };
      }

      if (!textContent || !phoneNumber) {
        return { ok: true, ignored: true };
      }

      const conversation = await this.prisma.whatsAppConversation.findUnique({
        where: {
          tenantId_phoneNumber: { tenantId: tenant.id, phoneNumber },
        },
      });

      if (!conversation) {
        return { ok: true, ignored: true };
      }

      // "!bot" command returns conversation to bot mode
      if (textContent.trim().toLowerCase() === '!bot') {
        await this.prisma.whatsAppConversation.update({
          where: { id: conversation.id },
          data: { handedOffToAgent: false, lastAgentResponseAt: null },
        });
        this.logger.log(
          `Conversation ${conversation.id} returned to bot mode`,
        );
        return { ok: true, action: 'returned_to_bot' };
      }

      // Mark conversation as handed off to agent
      if (!conversation.handedOffToAgent) {
        this.logger.log(
          `Conversation ${conversation.id} handed off to human agent`,
        );
      }

      await this.prisma.whatsAppConversation.update({
        where: { id: conversation.id },
        data: {
          handedOffToAgent: true,
          lastAgentResponseAt: new Date(),
          lastMessageAt: new Date(),
        },
      });

      // Persist agent message
      if (messageId) {
        await this.prisma.whatsAppMessageLog.create({
          data: {
            conversationId: conversation.id,
            messageId,
            direction: 'outgoing',
            content: textContent,
            messageType: 'text',
            aiResponse: false,
          },
        });
      }

      return { ok: true, action: 'agent_handoff' };
    }

    // --- Incoming message from customer ---

    if (!textContent) {
      return { ok: true, ignored: true, reason: 'non_text' };
    }

    // Check message limit
    if (tenant.messagesUsed >= tenant.messagesPerMonth) {
      this.logger.warn(`Message limit reached for tenant: ${tenantSlug}`);
      return { ok: false, reason: 'limit_reached' };
    }

    // Deduplication check
    const existingMsg = await this.prisma.whatsAppMessageLog.findUnique({
      where: { messageId },
    });
    if (existingMsg) {
      return { ok: true, ignored: true, reason: 'duplicate' };
    }

    // Persist conversation + message
    const pushName = message.pushName || undefined;
    const conversation = await this.prisma.whatsAppConversation.upsert({
      where: {
        tenantId_phoneNumber: { tenantId: tenant.id, phoneNumber },
      },
      update: {
        lastMessageAt: new Date(),
        contactName: pushName,
        unreadCount: { increment: 1 },
      },
      create: {
        tenantId: tenant.id,
        phoneNumber,
        lastMessageAt: new Date(),
        contactName: pushName,
        unreadCount: 1,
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

    // Check handoff timeout (30 min without agent response → return to bot)
    if (conversation.handedOffToAgent && conversation.lastAgentResponseAt) {
      const elapsed =
        Date.now() - conversation.lastAgentResponseAt.getTime();
      const timeoutMs = 30 * 60 * 1000; // 30 minutes

      if (elapsed > timeoutMs) {
        await this.prisma.whatsAppConversation.update({
          where: { id: conversation.id },
          data: { handedOffToAgent: false, lastAgentResponseAt: null },
        });
        this.logger.log(
          `Conversation ${conversation.id} returned to bot (timeout)`,
        );
      }
    }

    // Forward to Bot Engine (it will check handedOffToAgent itself)
    try {
      const res = await fetchWithTimeout(
        `${this.botEngineUrl}/api/v1/chat/whatsapp/webhook`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-tenant-id': tenant.id,
            'x-internal-secret': this.config.get('INTERNAL_API_SECRET') || '',
          },
          body: JSON.stringify({
            tenantId: tenant.id,
            from: phoneNumber,
            message: textContent,
            messageId,
            pushName: message.pushName ?? '',
            conversationId: conversation.id.toString(),
          }),
          timeout: 10000,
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

  /**
   * Internal endpoint: disconnect WhatsApp (logout, keeps instance).
   * Called by BFF-SaaS when user wants to change phone number.
   */
  @Delete('connect/:tenantId')
  async disconnect(@Param('tenantId') tenantId: string) {
    await this.whatsappService.disconnectInstance(tenantId);
    return { ok: true };
  }

  /**
   * Internal endpoint: fully deprovision WhatsApp instance.
   * Called when tenant account is closed or subscription cancelled.
   */
  @Delete('deprovision/:tenantId')
  async deprovision(@Param('tenantId') tenantId: string) {
    await this.whatsappService.deprovisionInstance(tenantId);
    return { ok: true };
  }
}
