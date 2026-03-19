import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  ForbiddenException,
  Logger,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';

@Controller('tenant/:tenantId/inbox')
@UseGuards(SupabaseGuard)
export class InboxController {
  private readonly logger = new Logger(InboxController.name);
  private readonly platformUrl: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  private async verifyOwnership(tenantId: string, userId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant)
      throw new ForbiddenException('Tenant not found or not owned');
    return tenant;
  }

  /** BigInt → string for JSON serialization */
  private serializeConversation(c: any) {
    return {
      ...c,
      id: c.id.toString(),
      messages: c.messages?.map((m: any) => this.serializeMessage(m)),
    };
  }

  private serializeMessage(m: any) {
    return {
      ...m,
      id: m.id.toString(),
      conversationId: m.conversationId.toString(),
    };
  }

  // ========== GET /conversations ==========

  @Get('conversations')
  async getConversations(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const where: any = { tenantId };
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { contactName: { contains: search, mode: 'insensitive' } },
        { phoneNumber: { contains: search } },
      ];
    }

    const conversations = await this.prisma.whatsAppConversation.findMany({
      where,
      orderBy: { lastMessageAt: 'desc' },
      take: 100,
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    return {
      conversations: conversations.map((c) => {
        const serialized = this.serializeConversation(c);
        // Flatten last message
        serialized.lastMessage = serialized.messages?.[0] || null;
        delete serialized.messages;
        return serialized;
      }),
    };
  }

  // ========== GET /conversations/:id/messages ==========

  @Get('conversations/:id/messages')
  async getMessages(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Query('cursor') cursor?: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const conversationId = BigInt(id);

    // Verify conversation belongs to tenant
    const conversation = await this.prisma.whatsAppConversation.findFirst({
      where: { id: conversationId, tenantId },
    });
    if (!conversation)
      throw new ForbiddenException('Conversation not found');

    const findArgs: any = {
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    };

    if (cursor) {
      findArgs.cursor = { id: BigInt(cursor) };
      findArgs.skip = 1; // skip the cursor itself
    }

    const messages = await this.prisma.whatsAppMessageLog.findMany(findArgs);

    // Reset unread count
    await this.prisma.whatsAppConversation.update({
      where: { id: conversationId },
      data: { unreadCount: 0 },
    });

    return {
      messages: messages.map((m) => this.serializeMessage(m)),
      nextCursor:
        messages.length === 50
          ? messages[messages.length - 1].id.toString()
          : null,
      conversation: this.serializeConversation(conversation),
    };
  }

  // ========== POST /conversations/:id/send ==========

  @Post('conversations/:id/send')
  async sendMessage(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { message: string },
  ) {
    const tenant = await this.verifyOwnership(tenantId, userId);

    const conversationId = BigInt(id);
    const conversation = await this.prisma.whatsAppConversation.findFirst({
      where: { id: conversationId, tenantId },
    });
    if (!conversation)
      throw new ForbiddenException('Conversation not found');

    if (!tenant.whatsappInstanceId) {
      throw new ForbiddenException('WhatsApp not connected');
    }

    // Send via Platform → Evolution
    const res = await fetch(`${this.platformUrl}/api/v1/whatsapp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instanceName: tenant.whatsappInstanceId,
        to: `${conversation.phoneNumber}@s.whatsapp.net`,
        text: body.message,
      }),
    });

    if (!res.ok) {
      this.logger.error(`Platform send error: ${res.status}`);
      throw new Error('Failed to send message');
    }

    // Persist message in DB
    const messageId = `dashboard-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const msg = await this.prisma.whatsAppMessageLog.create({
      data: {
        conversationId,
        messageId,
        direction: 'outgoing',
        content: body.message,
        messageType: 'text',
        aiResponse: false,
      },
    });

    // Mark as handed off to agent
    await this.prisma.whatsAppConversation.update({
      where: { id: conversationId },
      data: {
        handedOffToAgent: true,
        lastAgentResponseAt: new Date(),
        lastMessageAt: new Date(),
      },
    });

    return { message: this.serializeMessage(msg) };
  }

  // ========== PATCH /conversations/:id/toggle-bot ==========

  @Patch('conversations/:id/toggle-bot')
  async toggleBot(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { botActive: boolean },
  ) {
    await this.verifyOwnership(tenantId, userId);

    const conversationId = BigInt(id);
    const conversation = await this.prisma.whatsAppConversation.findFirst({
      where: { id: conversationId, tenantId },
    });
    if (!conversation)
      throw new ForbiddenException('Conversation not found');

    const updated = await this.prisma.whatsAppConversation.update({
      where: { id: conversationId },
      data: {
        handedOffToAgent: !body.botActive,
        lastAgentResponseAt: body.botActive ? null : new Date(),
      },
    });

    return { conversation: this.serializeConversation(updated) };
  }

  // ========== PATCH /conversations/:id/status ==========

  @Patch('conversations/:id/status')
  async updateStatus(
    @Param('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('id') userId: string,
    @Body() body: { status: string },
  ) {
    await this.verifyOwnership(tenantId, userId);

    if (!['open', 'closed'].includes(body.status)) {
      throw new ForbiddenException('Invalid status');
    }

    const conversationId = BigInt(id);
    const conversation = await this.prisma.whatsAppConversation.findFirst({
      where: { id: conversationId, tenantId },
    });
    if (!conversation)
      throw new ForbiddenException('Conversation not found');

    const updated = await this.prisma.whatsAppConversation.update({
      where: { id: conversationId },
      data: { status: body.status },
    });

    return { conversation: this.serializeConversation(updated) };
  }
}
