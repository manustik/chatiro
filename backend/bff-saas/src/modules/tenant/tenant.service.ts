import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma';
import { Prisma } from '@prisma/client';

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
    const existing = await this.prisma.tenant.findUnique({
      where: { slug: data.slug },
    });
    if (existing) {
      throw new ConflictException(`Slug "${data.slug}" is already taken`);
    }

    return this.prisma.tenant.create({
      data: {
        name: data.name,
        slug: data.slug,
        ownerId: data.ownerId,
        plan: data.plan ?? 'FREE_TRIAL',
        language: data.language ?? 'es',
        status: 'PROVISIONING',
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

  async isSlugAvailable(slug: string): Promise<boolean> {
    const existing = await this.prisma.tenant.findUnique({
      where: { slug },
    });
    return !existing;
  }
}
