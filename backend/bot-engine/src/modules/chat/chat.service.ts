import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { Tenant, TenantTool } from '@prisma/client';
import { AutomationRunnerService } from './automation-runner.service';
import { EmailNotificationService } from './email-notification.service';
import { fetchWithTimeout, withRetry } from '@chatiro/utils';

interface TenantConfig {
  tenant: Tenant;
  tools: TenantTool[];
  loadedAt: number;
}

interface IncomingMessage {
  tenantId: string;
  from: string;
  message: string;
  messageId: string;
  pushName?: string;
  conversationId: string;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private readonly sentinelUrl: string;
  private readonly platformUrl: string;
  private readonly aiModel: string;
  private readonly cacheTtl = 5 * 60 * 1000; // 5 minutes
  private configCache = new Map<string, TenantConfig>();

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private automationRunner: AutomationRunnerService,
    private emailNotification: EmailNotificationService,
  ) {
    this.sentinelUrl = this.config.getOrThrow('SENTINEL_AI_URL');
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
    this.aiModel = this.config.get('AI_MODEL') || 'google/gemma-3-4b-it:free';
  }

  async handleMessage(msg: IncomingMessage): Promise<void> {
    const config = await this.loadTenantConfig(msg.tenantId);
    if (!config) {
      this.logger.warn(`Tenant config not found: ${msg.tenantId}`);
      return;
    }

    const { tenant, tools } = config;

    // Check shared message pool (sum across all bots of the same owner)
    const usage = await this.prisma.tenant.aggregate({
      where: { ownerId: tenant.ownerId },
      _sum: { messagesUsed: true },
    });
    const totalUsed = usage._sum.messagesUsed || 0;

    if (totalUsed >= tenant.messagesPerMonth) {
      this.logger.warn(
        `Message limit reached for owner ${tenant.ownerId}: ${totalUsed}/${tenant.messagesPerMonth}`,
      );
      await this.sendResponse(
        tenant,
        msg.from,
        'Lo siento, se ha alcanzado el limite de mensajes del mes. Contacta al administrador para ampliar el plan.',
      );
      return;
    }

    // Check handoff — if conversation handed off to agent, skip bot
    const conversation = await this.prisma.whatsAppConversation.findUnique({
      where: { id: BigInt(msg.conversationId) },
    });

    if (conversation?.handedOffToAgent) {
      this.logger.debug(`Skipping — conversation handed off to agent`);
      return;
    }

    // Automation: KEYWORD trigger (fire-and-forget)
    this.automationRunner
      .evaluate({
        trigger: 'KEYWORD',
        tenant,
        data: { message: msg.message, phone: msg.from },
      })
      .catch((err) => this.logger.error('Automation KEYWORD eval failed', err));

    // Build context from last messages
    const recentMessages = await this.prisma.whatsAppMessageLog.findMany({
      where: { conversationId: BigInt(msg.conversationId) },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const chatHistory = recentMessages
      .reverse()
      .map((m) => ({
        role: m.direction === 'incoming' ? 'user' : 'assistant',
        content: m.content,
      }));

    // Build system prompt
    const systemPrompt = this.buildSystemPrompt(tenant);

    // Build tool definitions for AI
    const toolDefinitions = tools
      .filter((t) => t.enabled)
      .map((t) => ({
        type: 'function' as const,
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters,
        },
      }));

    // Call Sentinel AI
    const aiResponse = await this.callSentinelAI(
      systemPrompt,
      chatHistory,
      toolDefinitions,
      tenant.id,
    );

    if (!aiResponse) {
      this.logger.error('No response from Sentinel AI');
      return;
    }

    // Handle tool calls
    let finalResponse = aiResponse.content;
    let toolsUsed: string | null = null;

    if (aiResponse.tool_calls?.length) {
      toolsUsed = aiResponse.tool_calls.map((c: any) => c.function.name).join(',');

      const toolResults = await this.executeTools(
        aiResponse.tool_calls,
        tenant,
      );

      // Call AI again with tool results
      const followUp = await this.callSentinelAIWithToolResults(
        systemPrompt,
        chatHistory,
        aiResponse,
        toolResults,
        tenant.id,
      );

      finalResponse = followUp?.content || finalResponse;
    }

    if (!finalResponse) {
      this.logger.warn('No final response generated');
      return;
    }

    // Derive intent from tool usage
    const intent = this.deriveIntent(toolsUsed);

    // Send response via Platform → Evolution API
    await this.sendResponse(tenant, msg.from, finalResponse);

    // Persist outgoing message and increment usage
    await this.prisma.$transaction([
      this.prisma.whatsAppMessageLog.create({
        data: {
          conversationId: BigInt(msg.conversationId),
          messageId: `bot-${Date.now()}-${Math.random().toString(36).substring(7)}`,
          direction: 'outgoing',
          content: finalResponse,
          messageType: 'text',
          aiResponse: true,
          toolUsed: toolsUsed,
          intent,
        },
      }),
      this.prisma.tenant.update({
        where: { id: tenant.id },
        data: { messagesUsed: { increment: 1 } },
      }),
    ]);

    // Update incoming message with derived intent
    await this.prisma.whatsAppMessageLog.updateMany({
      where: {
        messageId: msg.messageId,
        conversationId: BigInt(msg.conversationId),
      },
      data: { intent },
    });
  }

  private static readonly TOOL_INTENT_MAP: Record<string, string> = {
    collect_lead: 'lead_capture',
    book_appointment: 'appointment_booking',
    get_business_info: 'information_request',
    get_business_hours: 'hours_inquiry',
    send_notification: 'notification',
  };

  private deriveIntent(toolsUsed: string | null): string {
    if (!toolsUsed) return 'general_conversation';
    const firstTool = toolsUsed.split(',')[0];
    return ChatService.TOOL_INTENT_MAP[firstTool] || 'tool_call';
  }

  private buildSystemPrompt(tenant: Tenant): string {
    if (tenant.systemPrompt) return tenant.systemPrompt;

    const parts = [
      `Eres ${tenant.botName || 'el asistente virtual'} de ${tenant.name}.`,
      `Respondes en ${tenant.language || 'español'}.`,
      `Eres amable, profesional y conciso.`,
    ];

    if (tenant.businessDescription) {
      parts.push(`\nSobre el negocio: ${tenant.businessDescription}`);
    }

    if (tenant.sector) {
      parts.push(`Sector: ${tenant.sector}.`);
    }

    if (tenant.welcomeMessage) {
      parts.push(
        `\nCuando alguien te saluda por primera vez, usa este mensaje de bienvenida como referencia: "${tenant.welcomeMessage}"`,
      );
    }

    parts.push(
      `\nSi no sabes la respuesta, usa las herramientas disponibles para buscar información.`,
      `Si no puedes resolver la consulta, ofrece transferir al cliente con un agente humano.`,
      `No inventes información. Si no tienes datos, dilo honestamente.`,
    );

    return parts.join('\n');
  }

  private async callSentinelAI(
    systemPrompt: string,
    messages: { role: string; content: string }[],
    tools: any[],
    tenantId: string,
  ): Promise<any> {
    try {
      const data = await withRetry(
        async () => {
          const res = await fetchWithTimeout(
            `${this.sentinelUrl}/api/v1/ai/chat/completion`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-tenant': tenantId,
              },
              body: JSON.stringify({
                model: this.aiModel,
                messages: [
                  { role: 'system', content: systemPrompt },
                  ...messages,
                ],
                tools: tools.length > 0 ? tools : undefined,
              }),
              timeout: 60000,
            },
          );

          if (!res.ok) {
            throw new Error(`Sentinel AI error: ${res.status}`);
          }

          return await res.json() as any;
        },
        {
          retries: 2,
          delay: 1000,
          onRetry: (err, attempt) =>
            this.logger.warn(`Sentinel AI retry ${attempt}: ${err.message}`),
        },
      );

      return {
        content: data.text || data.choices?.[0]?.message?.content || null,
        tool_calls: data.toolCalls || data.choices?.[0]?.message?.tool_calls || null,
      };
    } catch (err) {
      this.logger.error('Sentinel AI call failed', err);
      return null;
    }
  }

  private async callSentinelAIWithToolResults(
    systemPrompt: string,
    chatHistory: { role: string; content: string }[],
    assistantMessage: any,
    toolResults: { tool_call_id: string; content: string }[],
    tenantId: string,
  ): Promise<any> {
    const messages: any[] = [
      { role: 'system', content: systemPrompt },
      ...chatHistory,
      assistantMessage,
      ...toolResults.map((r) => ({
        role: 'tool',
        tool_call_id: r.tool_call_id,
        content: r.content,
      })),
    ];

    try {
      const res = await fetchWithTimeout(
        `${this.sentinelUrl}/api/v1/ai/chat/completion`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-tenant': tenantId,
          },
          body: JSON.stringify({ model: this.aiModel, messages }),
          timeout: 60000,
        },
      );

      if (!res.ok) return null;

      const data = await res.json() as any;
      return {
        content: data.text || data.choices?.[0]?.message?.content || null,
        tool_calls: data.toolCalls || data.choices?.[0]?.message?.tool_calls || null,
      };
    } catch (err) {
      this.logger.error('Sentinel AI follow-up failed', err);
      return null;
    }
  }

  private async executeTools(
    toolCalls: any[],
    tenant: Tenant,
  ): Promise<{ tool_call_id: string; content: string }[]> {
    const results: { tool_call_id: string; content: string }[] = [];

    for (const call of toolCalls) {
      const name = call.function.name;
      const args = JSON.parse(call.function.arguments || '{}');

      this.logger.debug(`Executing tool: ${name}`, args);

      let result: string;
      try {
        result = await this.executeTool(name, args, tenant);
      } catch (err) {
        this.logger.error(`Tool ${name} failed`, err);
        result = `Error executing ${name}: ${err}`;
      }

      results.push({ tool_call_id: call.id, content: result });
    }

    return results;
  }

  private async executeTool(
    name: string,
    args: any,
    tenant: Tenant,
  ): Promise<string> {
    switch (name) {
      case 'get_business_info':
        return this.toolGetBusinessInfo(tenant, args.query);

      case 'get_business_hours':
        return this.toolGetBusinessHours(tenant, args.day);

      case 'collect_lead':
        return this.toolCollectLead(tenant, args);

      case 'book_appointment':
        return this.toolBookAppointment(tenant, args);

      case 'send_notification':
        return `Notification sent: ${args.subject}`;

      default:
        return `Unknown tool: ${name}`;
    }
  }

  private async toolGetBusinessInfo(
    tenant: Tenant,
    query: string,
  ): Promise<string> {
    let context = '';

    // Search knowledge base chunks via Platform
    try {
      const res = await fetchWithTimeout(
        `${this.platformUrl}/api/v1/knowledge/${tenant.id}/search?query=${encodeURIComponent(query)}&topK=5`,
        { timeout: 15000 },
      );
      if (res.ok) {
        const { chunks } = (await res.json()) as {
          chunks: { content: string; similarity: number }[];
        };
        if (chunks?.length) {
          context += chunks.map((c) => c.content).join('\n\n');
        }
      }
    } catch (err) {
      this.logger.warn('Knowledge search failed, falling back to FAQ', err);
    }

    // Backwards compatible: append faqContent
    if (tenant.faqContent) {
      context += (context ? '\n\n' : '') + tenant.faqContent;
    }

    return context || 'No business information available.';
  }

  private toolGetBusinessHours(
    tenant: Tenant,
    day?: string,
  ): string {
    const hours = tenant.businessHours as Record<string, any> | null;
    if (!hours) return 'Business hours not configured.';

    if (day) {
      const dayLower = day.toLowerCase();
      const entry = hours[dayLower];
      if (!entry) return `No hours found for ${day}.`;
      if (entry.closed) return `Closed on ${day}.`;
      return `${day}: ${entry.open} - ${entry.close}`;
    }

    return Object.entries(hours)
      .map(([d, h]: [string, any]) =>
        h.closed ? `${d}: Cerrado` : `${d}: ${h.open} - ${h.close}`,
      )
      .join('\n');
  }

  private async toolCollectLead(
    tenant: Tenant,
    args: { name: string; email?: string; phone?: string; interest?: string },
  ): Promise<string> {
    await this.prisma.lead.create({
      data: {
        tenantId: tenant.id,
        name: args.name,
        email: args.email,
        phone: args.phone,
        interest: args.interest,
      },
    });

    // Automation: NEW_LEAD trigger (fire-and-forget)
    this.automationRunner
      .evaluate({
        trigger: 'NEW_LEAD',
        tenant,
        data: {
          name: args.name || '',
          email: args.email || '',
          phone: args.phone || '',
          interest: args.interest || '',
        },
      })
      .catch((err) => this.logger.error('Automation NEW_LEAD eval failed', err));

    // Email notification to owner (fire-and-forget)
    if (tenant.ownerEmail) {
      this.emailNotification
        .notifyNewLead(tenant.ownerEmail, tenant.name, args)
        .catch((err) => this.logger.error('Email NEW_LEAD failed', err));
    }

    return `Lead captured: ${args.name}. The business owner will be notified.`;
  }

  private async toolBookAppointment(
    tenant: Tenant,
    args: {
      name: string;
      date?: string;
      time?: string;
      service?: string;
      phone?: string;
    },
  ): Promise<string> {
    await this.prisma.appointment.create({
      data: {
        tenantId: tenant.id,
        name: args.name,
        date: args.date,
        time: args.time,
        service: args.service,
        phone: args.phone,
      },
    });

    // Automation: NEW_APPOINTMENT trigger (fire-and-forget)
    this.automationRunner
      .evaluate({
        trigger: 'NEW_APPOINTMENT',
        tenant,
        data: {
          name: args.name || '',
          phone: args.phone || '',
          date: args.date || '',
          time: args.time || '',
          service: args.service || '',
        },
      })
      .catch((err) => this.logger.error('Automation NEW_APPOINTMENT eval failed', err));

    // Email notification to owner (fire-and-forget)
    if (tenant.ownerEmail) {
      this.emailNotification
        .notifyNewAppointment(tenant.ownerEmail, tenant.name, args)
        .catch((err) => this.logger.error('Email NEW_APPOINTMENT failed', err));
    }

    return `Appointment request created for ${args.name}. The business owner will confirm.`;
  }

  private async sendResponse(
    tenant: Tenant,
    to: string,
    text: string,
  ): Promise<void> {
    if (!tenant.whatsappConnected) {
      this.logger.warn('WhatsApp not connected for tenant');
      return;
    }

    // Add "Powered by" footer for free trial plans
    const finalText =
      tenant.plan === 'FREE_TRIAL'
        ? `${text}\n\n— _Powered by Chatiro.com_`
        : text;

    try {
      await withRetry(
        async () => {
          const res = await fetchWithTimeout(
            `${this.platformUrl}/api/v1/whatsapp/send`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                tenantId: tenant.id,
                to,
                text: finalText,
              }),
              timeout: 15000,
            },
          );

          if (!res.ok) {
            throw new Error(`Send response failed: ${res.status}`);
          }
        },
        {
          retries: 2,
          delay: 500,
          onRetry: (err, attempt) =>
            this.logger.warn(`WhatsApp send retry ${attempt}: ${err.message}`),
        },
      );
    } catch (err) {
      this.logger.error('Failed to send WhatsApp response', err);
    }
  }

  private async loadTenantConfig(
    tenantId: string,
  ): Promise<TenantConfig | null> {
    const cached = this.configCache.get(tenantId);
    if (cached && Date.now() - cached.loadedAt < this.cacheTtl) {
      return cached;
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) return null;

    const tools = await this.prisma.tenantTool.findMany({
      where: { tenantId, enabled: true },
    });

    const config: TenantConfig = {
      tenant,
      tools,
      loadedAt: Date.now(),
    };

    this.configCache.set(tenantId, config);
    return config;
  }
}
