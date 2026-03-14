import { PrismaClient } from '@prisma/client';
import { logger } from '../lib/logger';

export interface TenantSeedData {
  name: string;
  slug: string;
  ownerId: string;
  plan?: 'FREE_TRIAL' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
  status?: 'PROVISIONING' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
  botName?: string;
  language?: string;
  sector?: string;
  welcomeMessage?: string;
  businessDescription?: string;
  businessHours?: any;
  faqContent?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  messagesPerMonth?: number;
}

const DEMO_TENANT: TenantSeedData = {
  name: 'Restaurante Demo',
  slug: 'demo-restaurante',
  ownerId: 'demo-owner-id',
  plan: 'STARTER',
  status: 'ACTIVE',
  botName: 'María',
  language: 'es',
  sector: 'restauracion',
  welcomeMessage:
    '¡Hola! Soy María, la asistente virtual del Restaurante Demo. ¿En qué puedo ayudarte?',
  businessDescription:
    'Restaurante de cocina mediterránea en el centro de Madrid. Especialidad en arroces y pescados frescos. Terraza con vistas.',
  businessHours: {
    monday: { open: '12:00', close: '23:00', closed: false },
    tuesday: { open: '12:00', close: '23:00', closed: false },
    wednesday: { open: '12:00', close: '23:00', closed: false },
    thursday: { open: '12:00', close: '23:00', closed: false },
    friday: { open: '12:00', close: '00:00', closed: false },
    saturday: { open: '12:00', close: '00:00', closed: false },
    sunday: { open: '12:00', close: '23:00', closed: false },
  },
  faqContent: [
    'P: ¿Tenéis terraza? R: Sí, tenemos una terraza con vistas al centro de Madrid.',
    'P: ¿Hacéis reservas? R: Sí, puedes reservar mesa por teléfono o a través de nuestro bot.',
    'P: ¿Cuál es vuestra especialidad? R: Somos especialistas en arroces y pescados frescos del día.',
    'P: ¿Tenéis menú del día? R: Sí, de lunes a viernes tenemos menú del día por 14,90€.',
    'P: ¿Aceptáis grupos? R: Sí, tenemos un salón privado para grupos de hasta 20 personas.',
    'P: ¿Tenéis opciones veganas? R: Sí, tenemos varias opciones veganas y vegetarianas en nuestra carta.',
  ].join('\n'),
  ownerEmail: 'demo@chatiro.com',
  ownerPhone: '+34600000000',
  messagesPerMonth: 1000,
};

export async function seedTenants(
  prisma: PrismaClient,
  tenants: TenantSeedData[] = [DEMO_TENANT],
) {
  logger.section('Creando tenants');

  const created = [];
  for (const data of tenants) {
    const tenant = await prisma.tenant.create({ data });
    logger.success(`${tenant.name} (${tenant.slug})`);
    created.push(tenant);
  }

  return created;
}
