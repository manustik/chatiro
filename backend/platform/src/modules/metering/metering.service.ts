import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma';

@Injectable()
export class MeteringService {
  private readonly logger = new Logger(MeteringService.name);

  constructor(private prisma: PrismaService) {}

  /** Runs at midnight on the 1st of every month */
  @Cron('0 0 1 * *')
  async resetMonthlyUsage(): Promise<void> {
    // Previous month label: e.g. "2026-02"
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const month = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;

    this.logger.log(
      `Archiving usage for month ${month} and resetting counters`,
    );

    const tenants = await this.prisma.tenant.findMany({
      where: { messagesUsed: { gt: 0 } },
      select: { id: true, messagesUsed: true },
    });

    if (tenants.length === 0) {
      this.logger.log('No tenants with usage to archive');
      return;
    }

    // Archive each tenant's usage into UsageRecord
    for (const tenant of tenants) {
      await this.prisma.usageRecord.upsert({
        where: { tenantId_month: { tenantId: tenant.id, month } },
        update: { messages: tenant.messagesUsed },
        create: {
          tenantId: tenant.id,
          month,
          messages: tenant.messagesUsed,
        },
      });
    }

    // Reset all counters in a single query
    await this.prisma.tenant.updateMany({
      where: { messagesUsed: { gt: 0 } },
      data: { messagesUsed: 0 },
    });

    this.logger.log(`Archived and reset usage for ${tenants.length} tenant(s)`);
  }
}
