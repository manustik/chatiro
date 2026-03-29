import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { Tenant } from '@prisma/client';
import { fetchWithTimeout } from '@chatiro/utils';

interface AutomationCache {
  automations: any[];
  loadedAt: number;
}

interface AutomationEvent {
  trigger: 'NEW_LEAD' | 'NEW_APPOINTMENT' | 'KEYWORD';
  tenant: Tenant;
  data: Record<string, string>;
}

@Injectable()
export class AutomationRunnerService {
  private readonly logger = new Logger(AutomationRunnerService.name);
  private readonly platformUrl: string;
  private readonly cacheTtl = 5 * 60 * 1000; // 5 minutes
  private cache = new Map<string, AutomationCache>();

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.platformUrl = this.config.getOrThrow('PLATFORM_URL');
  }

  async evaluate(event: AutomationEvent): Promise<void> {
    const automations = await this.loadAutomations(event.tenant.id);
    const matching = automations.filter((a) => {
      if (!a.enabled || a.triggerType !== event.trigger) return false;

      if (event.trigger === 'KEYWORD') {
        const keywords: string[] = a.triggerConfig?.keywords || [];
        if (keywords.length === 0) return false;
        const message = (event.data.message || '').toLowerCase();
        return keywords.some((kw) => message.includes(kw.toLowerCase()));
      }

      return true;
    });

    for (const automation of matching) {
      this.executeAction(automation, event).catch((err) => {
        this.logger.error(
          `Automation ${automation.id} execution failed: ${err}`,
        );
      });
    }
  }

  async executeAction(automation: any, event: AutomationEvent): Promise<void> {
    const { tenant } = event;

    if (automation.actionType === 'SEND_WHATSAPP') {
      const template = automation.actionConfig?.message || '';
      const text = this.renderTemplate(template, event.data);

      if (!text || !event.data.phone) {
        this.logger.warn(
          `Automation ${automation.id}: missing message or phone, skipping`,
        );
        return;
      }

      await this.sendWhatsApp(tenant, event.data.phone, text);
    } else if (automation.actionType === 'NOTIFY_OWNER') {
      const template =
        automation.actionConfig?.message || 'Nuevo evento: {{name}}';
      const text = this.renderTemplate(template, event.data);

      if (!tenant.ownerPhone) {
        this.logger.warn(
          `Automation ${automation.id}: no ownerPhone configured, skipping`,
        );
        return;
      }

      await this.sendWhatsApp(tenant, tenant.ownerPhone, text);
    }

    await this.prisma.automation.update({
      where: { id: automation.id },
      data: { executionCount: { increment: 1 } },
    });

    this.logger.log(
      `Automation ${automation.id} (${automation.name}) executed for tenant ${tenant.id}`,
    );
  }

  renderTemplate(template: string, variables: Record<string, string>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] || '');
  }

  private async sendWhatsApp(
    tenant: Tenant,
    to: string,
    text: string,
  ): Promise<void> {
    if (!tenant.whatsappInstanceId) return;

    const res = await fetchWithTimeout(`${this.platformUrl}/api/v1/whatsapp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instanceName: tenant.whatsappInstanceId,
        to,
        text,
      }),
      timeout: 15000,
    });

    if (!res.ok) {
      this.logger.error(`Automation WhatsApp send failed: ${res.status}`);
    }
  }

  private async loadAutomations(tenantId: string): Promise<any[]> {
    const cached = this.cache.get(tenantId);
    if (cached && Date.now() - cached.loadedAt < this.cacheTtl) {
      return cached.automations;
    }

    const automations = await this.prisma.automation.findMany({
      where: { tenantId, enabled: true },
    });

    this.cache.set(tenantId, {
      automations,
      loadedAt: Date.now(),
    });

    return automations;
  }
}
