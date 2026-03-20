import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
  ForbiddenException,
  UseGuards,
  Query,
} from '@nestjs/common';
import { SupabaseGuard, CurrentUser } from '../auth';
import { PrismaService } from '../../prisma';

@Controller('tenant/:tenantId/crm')
@UseGuards(SupabaseGuard)
export class CrmController {
  constructor(private prisma: PrismaService) {}

  private async verifyOwnership(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    const tenant = await this.prisma.tenant.findFirst({
      where: { id: tenantId, ownerId: userId },
    });
    if (!tenant)
      throw new ForbiddenException('Tenant not found or not owned');
  }

  // ========== CONTACTS ==========

  @Get('contacts')
  async getContacts(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('search') search?: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const searchFilter = search?.trim()
      ? {
          OR: [
            { contactName: { contains: search.trim(), mode: 'insensitive' as const } },
            { phoneNumber: { contains: search.trim() } },
          ],
        }
      : {};

    const [conversations, leadsByPhone, appointmentsByPhone] = await Promise.all([
      this.prisma.whatsAppConversation.findMany({
        where: { tenantId, ...searchFilter },
        orderBy: { lastMessageAt: 'desc' },
        take: 100,
        include: { _count: { select: { messages: true } } },
      }),
      this.prisma.lead.groupBy({
        by: ['phone'],
        _count: true,
        where: { tenantId, phone: { not: null } },
      }),
      this.prisma.appointment.groupBy({
        by: ['phone'],
        _count: true,
        where: { tenantId, phone: { not: null } },
      }),
    ]);

    const leadsMap = new Map(leadsByPhone.map((l) => [l.phone, l._count]));
    const appointmentsMap = new Map(appointmentsByPhone.map((a) => [a.phone, a._count]));

    const contacts = conversations.map((c) => ({
      id: c.id.toString(),
      name: c.contactName,
      phone: c.phoneNumber,
      lastMessageAt: c.lastMessageAt,
      totalMessages: c._count.messages,
      status: c.status,
      handedOff: c.handedOffToAgent,
      leadsCount: leadsMap.get(c.phoneNumber) || 0,
      appointmentsCount: appointmentsMap.get(c.phoneNumber) || 0,
    }));

    return { contacts, total: contacts.length };
  }

  // ========== LEADS ==========

  @Get('leads')
  async getLeads(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('status') status?: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const where: any = { tenantId };
    if (status) where.status = status;

    const leads = await this.prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const counts = await this.prisma.lead.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: true,
    });

    return {
      leads,
      counts: counts.reduce(
        (acc, c) => ({ ...acc, [c.status]: c._count }),
        {} as Record<string, number>,
      ),
    };
  }

  @Patch('leads/:leadId')
  async updateLead(
    @Param('tenantId') tenantId: string,
    @Param('leadId') leadId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { status?: string },
  ) {
    await this.verifyOwnership(tenantId, userId);

    const lead = await this.prisma.lead.findFirst({
      where: { id: leadId, tenantId },
    });
    if (!lead)
      throw new ForbiddenException('Lead not found');

    const updated = await this.prisma.lead.update({
      where: { id: leadId },
      data: { status: body.status },
    });

    return { lead: updated };
  }

  // ========== APPOINTMENTS ==========

  @Get('appointments')
  async getAppointments(
    @Param('tenantId') tenantId: string,
    @CurrentUser('id') userId: string,
    @Query('status') status?: string,
  ) {
    await this.verifyOwnership(tenantId, userId);

    const where: any = { tenantId };
    if (status) where.status = status;

    const appointments = await this.prisma.appointment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const counts = await this.prisma.appointment.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: true,
    });

    return {
      appointments,
      counts: counts.reduce(
        (acc, c) => ({ ...acc, [c.status]: c._count }),
        {} as Record<string, number>,
      ),
    };
  }

  @Patch('appointments/:appointmentId')
  async updateAppointment(
    @Param('tenantId') tenantId: string,
    @Param('appointmentId') appointmentId: string,
    @CurrentUser('id') userId: string,
    @Body() body: { status?: string },
  ) {
    await this.verifyOwnership(tenantId, userId);

    const appointment = await this.prisma.appointment.findFirst({
      where: { id: appointmentId, tenantId },
    });
    if (!appointment)
      throw new ForbiddenException('Appointment not found');

    const updated = await this.prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: body.status },
    });

    return { appointment: updated };
  }
}
