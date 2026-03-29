import { Body, Controller, Headers, Logger, Post, UseGuards } from '@nestjs/common';
import { InternalApiGuard } from '../../guards/internal-api.guard';
import { ChatService } from './chat.service';

@UseGuards(InternalApiGuard)
@Controller('chat')
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(private chatService: ChatService) {}

  @Post('whatsapp/webhook')
  async handleWhatsAppMessage(
    @Headers('x-tenant-id') tenantId: string,
    @Body()
    body: {
      tenantId: string;
      from: string;
      message: string;
      messageId: string;
      pushName?: string;
      conversationId: string;
    },
  ) {
    const effectiveTenantId = tenantId || body.tenantId;

    this.logger.log(
      `Message from ${body.from} for tenant ${effectiveTenantId}: "${body.message.substring(0, 50)}..."`,
    );

    // Process async — don't block the webhook response
    this.chatService.handleMessage({
      ...body,
      tenantId: effectiveTenantId,
    }).catch((err) => {
      this.logger.error('Failed to process message', err);
    });

    return { ok: true };
  }
}
