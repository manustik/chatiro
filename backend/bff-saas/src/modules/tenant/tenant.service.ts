import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma';
import { Prisma } from '@prisma/client';
import type { SectorTemplate } from './sector-templates';

const PLAN_LIMITS: Record<string, { maxBots: number; messagesPerMonth: number; maxDocs: number }> = {
  FREE_TRIAL: { maxBots: 1, messagesPerMonth: 100, maxDocs: 3 },
  STARTER: { maxBots: 3, messagesPerMonth: 1000, maxDocs: 10 },
  PROFESSIONAL: { maxBots: 10, messagesPerMonth: 5000, maxDocs: 50 },
  ENTERPRISE: { maxBots: 50, messagesPerMonth: 25000, maxDocs: -1 },
};

@Injectable()
export class TenantService {
  constructor(private prisma: PrismaService) {}

  async findByOwner(ownerId: string) {
    return this.prisma.tenant.findFirst({
      where: { ownerId },
    });
  }

  async findAllByOwner(ownerId: string) {
    return this.prisma.tenant.findMany({
      where: { ownerId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    return this.prisma.tenant.findUnique({
      where: { slug },
    });
  }

  async create(data: {
    name: string;
    slug: string;
    ownerId: string;
    plan?: 'FREE_TRIAL' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
    language?: string;
  }) {
    // Check bot limit for user's plan
    const existingTenants = await this.prisma.tenant.findMany({
      where: { ownerId: data.ownerId },
      select: { plan: true },
    });

    const userPlan = existingTenants[0]?.plan ?? 'FREE_TRIAL';
    const limits = PLAN_LIMITS[userPlan] ?? PLAN_LIMITS.FREE_TRIAL;

    if (existingTenants.length >= limits.maxBots) {
      throw new ForbiddenException(
        `Tu plan ${userPlan.replace('_', ' ')} permite un maximo de ${limits.maxBots} bot(s). Mejora tu plan para crear mas.`,
      );
    }

    const slugTaken = await this.prisma.tenant.findUnique({
      where: { slug: data.slug },
    });
    if (slugTaken) {
      throw new ConflictException(`Slug "${data.slug}" is already taken`);
    }

    return this.prisma.tenant.create({
      data: {
        name: data.name,
        slug: data.slug,
        ownerId: data.ownerId,
        plan: data.plan ?? userPlan,
        language: data.language ?? 'es',
        messagesPerMonth: limits.messagesPerMonth,
        status: 'ACTIVE',
      },
    });
  }

  async update(id: string, ownerId: string, data: Prisma.TenantUpdateInput) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, ownerId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return this.prisma.tenant.update({
      where: { id },
      data,
    });
  }

  async updateConfig(
    id: string,
    ownerId: string,
    config: {
      botName?: string;
      welcomeMessage?: string;
      businessDescription?: string;
      businessHours?: Record<string, any>;
      faqContent?: string;
      sector?: string;
      language?: string;
    },
  ) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, ownerId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return this.prisma.tenant.update({
      where: { id },
      data: config,
    });
  }

  async applyTemplate(
    id: string,
    ownerId: string,
    template: SectorTemplate,
  ) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, ownerId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return this.prisma.tenant.update({
      where: { id },
      data: {
        botName: template.botName,
        welcomeMessage: template.welcomeMessage,
        businessDescription: template.businessDescription,
        faqContent: template.faqContent,
        businessHours: template.businessHours,
        sector: template.sector,
      },
    });
  }

  getPlanLimits(plan: string) {
    return PLAN_LIMITS[plan] ?? PLAN_LIMITS.FREE_TRIAL;
  }

  async deleteTenant(id: string, ownerId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id, ownerId },
    });
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    // Cascade delete handles conversations, messages, tools, etc.
    await this.prisma.tenant.delete({ where: { id } });
  }

  async isSlugAvailable(slug: string): Promise<boolean> {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug },
    });
    return !existing;
  }
}
