import {
  Controller,
  Get,
  Param,
  ForbiddenException,
  UseGuards,
  Query,
} from '@nestjs/common';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';

@Controller('tenant/:tenantId/analytics')
@UseGuards(SupabaseGuard)
export class AnalyticsController {
  constructor(private prisma: PrismaService) {}

  private async verifyPaidPlan(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant)
      throw new ForbiddenException('Tenant not found or not owned');
    if (tenant.plan === 'FREE_TRIAL')
      throw new ForbiddenException(
        'Analytics no esta disponible en el plan gratuito. Mejora tu plan para acceder.',
      );
  }

  @Get('overview')
  async getOverview(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('days') daysParam?: string,
  ) {
    await this.verifyPaidPlan(tenantId, userId);

    const days = Math.min(parseInt(daysParam || '30', 10) || 30, 90);
    const since = new Date();
    since.setDate(since.getDate() - days);

    // Get all conversations for this tenant
    const conversations = await this.prisma.whatsAppConversation.findMany({
      where: { tenantId },
      select: { id: true },
    });
    const conversationIds = conversations.map((c) => c.id);

    if (!conversationIds.length) {
      return {
        totalMessages: 0,
        incoming: 0,
        outgoing: 0,
        aiResponses: 0,
        uniqueContacts: 0,
        messagesPerDay: [],
        topTools: [],
        topIntents: [],
      };
    }

    // Messages in period
    const messages = await this.prisma.whatsAppMessageLog.findMany({
      where: {
        conversationId: { in: conversationIds },
        createdAt: { gte: since },
      },
      select: {
        direction: true,
        aiResponse: true,
        toolUsed: true,
        intent: true,
        createdAt: true,
      },
    });

    const incoming = messages.filter((m) => m.direction === 'incoming').length;
    const outgoing = messages.filter((m) => m.direction === 'outgoing').length;
    const aiResponses = messages.filter((m) => m.aiResponse).length;

    // Unique contacts
    const uniqueContacts = await this.prisma.whatsAppConversation.count({
      where: { tenantId },
    });

    // Messages per day
    const dayMap = new Map<string, { incoming: number; outgoing: number }>();
    for (const m of messages) {
      const day = m.createdAt.toISOString().slice(0, 10);
      const entry = dayMap.get(day) || { incoming: 0, outgoing: 0 };
      if (m.direction === 'incoming') entry.incoming++;
      else entry.outgoing++;
      dayMap.set(day, entry);
    }

    // Fill missing days
    const messagesPerDay: { date: string; incoming: number; outgoing: number }[] = [];
    const cursor = new Date(since);
    const today = new Date();
    while (cursor <= today) {
      const key = cursor.toISOString().slice(0, 10);
      const entry = dayMap.get(key) || { incoming: 0, outgoing: 0 };
      messagesPerDay.push({ date: key, ...entry });
      cursor.setDate(cursor.getDate() + 1);
    }

    // Top tools used
    const toolCounts = new Map<string, number>();
    for (const m of messages) {
      if (m.toolUsed) {
        toolCounts.set(m.toolUsed, (toolCounts.get(m.toolUsed) || 0) + 1);
      }
    }
    const topTools = [...toolCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    // Top intents
    const intentCounts = new Map<string, number>();
    for (const m of messages) {
      if (m.intent) {
        intentCounts.set(m.intent, (intentCounts.get(m.intent) || 0) + 1);
      }
    }
    const topIntents = [...intentCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));

    return {
      totalMessages: messages.length,
      incoming,
      outgoing,
      aiResponses,
      uniqueContacts,
      messagesPerDay,
      topTools,
      topIntents,
    };
  }
}
