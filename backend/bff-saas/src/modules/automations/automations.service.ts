import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma';
import { CreateAutomationDto, UpdateAutomationDto } from '@chatiro/dtos';

const PLAN_ORDER = ['FREE_TRIAL', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE'];

@Injectable()
export class AutomationsService {
  constructor(private prisma: PrismaService) {}

  private async verifyOwnership(tenantId: string, userId: string) {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant) throw new ForbiddenException('Tenant not found or not owned');
    return tenant;
  }

  async list(tenantId: string, userId: string) {
    await this.verifyOwnership(tenantId, userId);
    return this.prisma.automation.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async create(tenantId: string, userId: string, data: CreateAutomationDto) {
    const tenant = await this.verifyOwnership(tenantId, userId);
    const planIdx = PLAN_ORDER.indexOf(tenant.plan);
    if (planIdx < PLAN_ORDER.indexOf('ENTERPRISE')) {
      throw new ForbiddenException(
        'Automations require Enterprise plan',
      );
    }

    return this.prisma.automation.create({
      data: {
        tenantId,
        name: data.name,
        triggerType: data.triggerType,
        triggerConfig: data.triggerConfig,
        actionType: data.actionType,
        actionConfig: data.actionConfig,
      },
    });
  }

  async detail(tenantId: string, userId: string, automationId: string) {
    await this.verifyOwnership(tenantId, userId);
    const automation = await this.prisma.automation.findFirst({
      where: { id: automationId, tenantId },
    });
    if (!automation) throw new NotFoundException('Automation not found');
    return automation;
  }

  async update(
    tenantId: string,
    userId: string,
    automationId: string,
    data: UpdateAutomationDto,
  ) {
    await this.verifyOwnership(tenantId, userId);
    const automation = await this.prisma.automation.findFirst({
      where: { id: automationId, tenantId },
    });
    if (!automation) throw new NotFoundException('Automation not found');

    return this.prisma.automation.update({
      where: { id: automationId },
      data,
    });
  }

  async remove(tenantId: string, userId: string, automationId: string) {
    await this.verifyOwnership(tenantId, userId);
    const automation = await this.prisma.automation.findFirst({
      where: { id: automationId, tenantId },
    });
    if (!automation) throw new NotFoundException('Automation not found');
    await this.prisma.automation.delete({ where: { id: automationId } });
  }
}
