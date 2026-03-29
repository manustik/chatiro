import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma';
import { fetchWithTimeout } from '@chatiro/utils';

const PLAN_ORDER = ['FREE_TRIAL', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE'];

@Injectable()
export class CampaignsService {
  private readonly logger = new Logger(CampaignsService.name);

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {}

  private async verifyOwnership(tenantId: string, userId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant) throw new ForbiddenException('Tenant not found or not owned');
    return tenant;
  }

  async list(tenantId: string, userId: string) {
    await this.verifyOwnership(tenantId, userId);
    return this.prisma.campaign.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async create(
    tenantId: string,
    userId: string,
    data: { name: string; message: string },
  ) {
    const tenant = await this.verifyOwnership(tenantId, userId);
    const planIdx = PLAN_ORDER.indexOf(tenant.plan);
    if (planIdx < PLAN_ORDER.indexOf('PROFESSIONAL')) {
      throw new ForbiddenException(
        'Campaigns require Professional plan or higher',
      );
    }

    return this.prisma.campaign.create({
      data: {
        tenantId,
        name: data.name,
        message: data.message,
      },
    });
  }

  async detail(tenantId: string, userId: string, campaignId: string) {
    await this.verifyOwnership(tenantId, userId);
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: campaignId, tenantId },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 100,
        },
      },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    return campaign;
  }

  async send(tenantId: string, userId: string, campaignId: string) {
    const tenant = await this.verifyOwnership(tenantId, userId);

    if (!tenant.whatsappConnected) {
      throw new BadRequestException('WhatsApp is not connected');
    }

    const campaign = await this.prisma.campaign.findFirst({
      where: { id: campaignId, tenantId, status: 'DRAFT' },
    });
    if (!campaign) {
      throw new NotFoundException('Campaign not found or not in DRAFT status');
    }

    // Get all contacts from conversations
    const conversations = await this.prisma.whatsAppConversation.findMany({
      where: { tenantId },
      select: { phoneNumber: true },
    });

    if (conversations.length === 0) {
      throw new BadRequestException('No contacts to send to');
    }

    // Update campaign to SENDING
    await this.prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: 'SENDING',
        recipientCount: conversations.length,
      },
    });

    // Send messages asynchronously
    this.sendMessages(tenant, campaign, conversations).catch((err) => {
      this.logger.error(`Campaign ${campaignId} send failed: ${err}`);
    });

    return this.prisma.campaign.findUnique({ where: { id: campaignId } });
  }

  private async sendMessages(
    tenant: any,
    campaign: any,
    conversations: { phoneNumber: string }[],
  ) {
    const platformUrl = this.config.get('PLATFORM_URL') || 'http://localhost:3011';
    let sentCount = 0;
    let failedCount = 0;

    for (const conv of conversations) {
      try {
        const res = await fetchWithTimeout(
          `${platformUrl}/api/v1/whatsapp/send`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tenantId: tenant.id,
              phone: conv.phoneNumber,
              message: campaign.message,
            }),
            timeout: 15000,
          },
        );

        const status = res.ok ? 'sent' : 'failed';
        const errorMsg = res.ok ? null : `HTTP ${res.status}`;
        if (res.ok) sentCount++;
        else failedCount++;

        await this.prisma.campaignMessage.create({
          data: {
            campaignId: campaign.id,
            phone: conv.phoneNumber,
            status,
            errorMsg,
            sentAt: res.ok ? new Date() : null,
          },
        });
      } catch (err: any) {
        failedCount++;
        await this.prisma.campaignMessage.create({
          data: {
            campaignId: campaign.id,
            phone: conv.phoneNumber,
            status: 'failed',
            errorMsg: err.message || 'Unknown error',
          },
        });
      }
    }

    await this.prisma.campaign.update({
      where: { id: campaign.id },
      data: {
        status: failedCount === conversations.length ? 'FAILED' : 'SENT',
        sentCount,
        failedCount,
        sentAt: new Date(),
      },
    });

    this.logger.log(
      `Campaign ${campaign.id}: ${sentCount} sent, ${failedCount} failed`,
    );
  }

  async remove(tenantId: string, userId: string, campaignId: string) {
    await this.verifyOwnership(tenantId, userId);
    const campaign = await this.prisma.campaign.findFirst({
      where: { id: campaignId, tenantId },
    });
    if (!campaign) throw new NotFoundException('Campaign not found');
    if (campaign.status !== 'DRAFT') {
      throw new BadRequestException('Only draft campaigns can be deleted');
    }
    await this.prisma.campaign.delete({ where: { id: campaignId } });
  }
}
