import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

/**
 * Order matters: delete children before parents (respecting FK constraints)
 */
const DELETE_ORDER = [
  'WhatsAppMessageLog',
  'WhatsAppConversation',
  'KnowledgeChunk',
  'KnowledgeDocument',
  'TenantTool',
  'TenantApiKey',
  'UsageRecord',
  'Lead',
  'Appointment',
  'Tenant',
] as const;

export async function clearDatabase(prisma: PrismaClient): Promise<void> {
  logger.section('Limpiando base de datos');

  for (const table of DELETE_ORDER) {
    const result = await prisma.$executeRawUnsafe(`DELETE FROM "${table}"`);
    if (result > 0) {
      logger.info(`${table}: ${result} registros eliminados`);
    }
  }

  // Reset autoincrement sequences
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"WhatsAppConversation"', 'id'), 1, false)`,
  );
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"WhatsAppMessageLog"', 'id'), 1, false)`,
  );

  logger.success('Base de datos limpia');
}
