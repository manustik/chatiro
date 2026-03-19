import { PrismaClient } from '@prisma/client';
import { Preset } from './seed.config';
import { clearDatabase } from './lib/database-cleanup';
import { logger } from './lib/logger';
import { seedTenants, buildAllPlansTenants, TenantSeedData } from './seeders/tenant.seed';
import { seedTools } from './seeders/tools.seed';
import { seedConversations } from './seeders/conversations.seed';
import {
  seedSupabaseUsers,
  deleteAllSupabaseUsers,
  getSeedUsers,
} from './seeders/supabase-users.seed';

export async function seedDatabase(
  prisma: PrismaClient,
  preset: Preset,
  options?: { ownerId?: string },
): Promise<void> {
  // 1. Always clear everything
  await deleteAllSupabaseUsers();
  await clearDatabase(prisma);

  // 2. Seed based on preset
  if (preset === 'empty') {
    logger.info('Preset vacío — no se crean datos');
    return;
  }

  if (preset === 'demo') {
    const tenants = await seedTenants(prisma);
    await seedTools(prisma, tenants[0].id);
    return;
  }

  // Presets that need Supabase users: fresh & all-plans
  const users = await seedSupabaseUsers();
  const seedUsers = getSeedUsers();
  const plans: Array<TenantSeedData['plan']> = [
    'FREE_TRIAL',
    'STARTER',
    'PROFESSIONAL',
    'ENTERPRISE',
  ];

  // Print credentials
  logger.section('Credenciales de acceso');
  for (let i = 0; i < users.length; i++) {
    logger.keyValue(
      plans[i]!,
      `${seedUsers[i].email} / ${seedUsers[i].password}`,
    );
  }

  if (preset === 'fresh') {
    logger.info('Preset fresh — cuentas creadas, sin tenants (listo para onboarding)');
    return;
  }

  if (preset === 'all-plans') {
    // Create tenants
    const allTenantsData: TenantSeedData[] = [];
    for (let i = 0; i < users.length; i++) {
      const planTenants = buildAllPlansTenants(users[i].id);
      const tenantData = planTenants.find((t) => t.plan === plans[i]);
      if (tenantData) {
        allTenantsData.push(tenantData);
      }
    }

    const tenants = await seedTenants(prisma, allTenantsData);

    for (const tenant of tenants) {
      await seedTools(prisma, tenant.id);
    }

    // Seed conversations for all tenants
    await seedConversations(
      prisma,
      tenants.map((t) => ({ id: t.id, slug: t.slug })),
    );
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
