import { PrismaClient } from '@prisma/client';
import { Preset } from './seed.config';
import { clearDatabase } from './lib/database-cleanup';
import { logger } from './lib/logger';
import { seedTenants, buildAllPlansTenants, TenantSeedData } from './seeders/tenant.seed';
import { seedTools } from './seeders/tools.seed';
import {
  seedSupabaseUsers,
  deleteSupabaseUsers,
  getSeedUsers,
} from './seeders/supabase-users.seed';

export async function seedDatabase(
  prisma: PrismaClient,
  preset: Preset,
  options?: { ownerId?: string },
): Promise<void> {
  // 1. Always clear DB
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

  if (preset === 'all-plans') {
    // Delete old seed users from Supabase, then create fresh ones
    await deleteSupabaseUsers();
    const users = await seedSupabaseUsers();
    const seedUsers = getSeedUsers();

    // Map: FREE_TRIAL=0, STARTER=1, PROFESSIONAL=2, ENTERPRISE=3
    const plans: Array<TenantSeedData['plan']> = [
      'FREE_TRIAL',
      'STARTER',
      'PROFESSIONAL',
      'ENTERPRISE',
    ];

    const allTenantsData: TenantSeedData[] = [];
    for (let i = 0; i < users.length; i++) {
      const planTenants = buildAllPlansTenants(users[i].id);
      // Each user gets only the tenant matching their plan index
      const tenantData = planTenants.find((t) => t.plan === plans[i]);
      if (tenantData) {
        allTenantsData.push(tenantData);
      }
    }

    const tenants = await seedTenants(prisma, allTenantsData);

    for (const tenant of tenants) {
      await seedTools(prisma, tenant.id);
    }

    // Print credentials
    logger.section('Credenciales de acceso');
    for (let i = 0; i < users.length; i++) {
      logger.keyValue(
        plans[i]!,
        `${seedUsers[i].email} / ${seedUsers[i].password}`,
      );
    }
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
