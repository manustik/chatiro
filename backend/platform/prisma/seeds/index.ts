import { PrismaClient } from '@prisma/client';
import { Preset } from './seed.config';
import { clearDatabase } from './lib/database-cleanup';
import { logger } from './lib/logger';
import { seedTenants } from './seeders/tenant.seed';
import { seedTools } from './seeders/tools.seed';

export async function seedDatabase(
  prisma: PrismaClient,
  preset: Preset,
): Promise<void> {
  // 1. Always clear
  await clearDatabase(prisma);

  // 2. Seed based on preset
  if (preset === 'empty') {
    logger.info('Preset vacío — no se crean datos');
    return;
  }

  if (preset === 'demo') {
    const tenants = await seedTenants(prisma);
    await seedTools(prisma, tenants[0].id);
  }
}

export async function countRecords(
  prisma: PrismaClient,
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  counts['Tenant'] = await prisma.tenant.count();
  counts['TenantTool'] = await prisma.tenantTool.count();
  counts['WhatsAppConversation'] = await prisma.whatsAppConversation.count();
  counts['WhatsAppMessageLog'] = await prisma.whatsAppMessageLog.count();
  counts['Lead'] = await prisma.lead.count();
  counts['Appointment'] = await prisma.appointment.count();
  counts['UsageRecord'] = await prisma.usageRecord.count();
  return counts;
}
