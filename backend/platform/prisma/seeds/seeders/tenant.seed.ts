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
  // WhatsApp — Meta Cloud API (connected via Embedded Signup, not seeded)
  whatsappProvider?: 'META_CLOUD';
  whatsappConnected?: boolean;
  whatsappPhoneNumber?: string | null;
  whatsappPhoneNumberId?: string | null;
  whatsappAccessToken?: string | null;
  whatsappInstanceId?: string | null;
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
  // WhatsApp — users connect via Embedded Signup, not seeded
  whatsappProvider: 'META_CLOUD',
  whatsappConnected: false,
  whatsappPhoneNumber: null,
  whatsappPhoneNumberId: null,
  whatsappAccessToken: null,
  whatsappInstanceId: null,
};

const PLAN_LIMITS: Record<string, number> = {
  FREE_TRIAL: 100,
  STARTER: 1000,
  PROFESSIONAL: 5000,
  ENTERPRISE: 25000,
};

export function buildAllPlansTenants(ownerId: string): TenantSeedData[] {
  return [
    {
      name: 'Peluquería Luna',
      slug: 'peluqueria-luna',
      ownerId,
      plan: 'FREE_TRIAL',
      status: 'ACTIVE',
      botName: 'Luna',
      language: 'es',
      sector: 'belleza',
      welcomeMessage: '¡Hola! Soy Luna, tu asistente de la peluquería. ¿Quieres pedir cita?',
      businessDescription: 'Peluquería y estética unisex en Barcelona. Cortes, coloración, tratamientos capilares y estética facial.',
      businessHours: {
        monday: { open: '09:00', close: '20:00', closed: false },
        tuesday: { open: '09:00', close: '20:00', closed: false },
        wednesday: { open: '09:00', close: '20:00', closed: false },
        thursday: { open: '09:00', close: '20:00', closed: false },
        friday: { open: '09:00', close: '21:00', closed: false },
        saturday: { open: '10:00', close: '14:00', closed: false },
        sunday: { open: '00:00', close: '00:00', closed: true },
      },
      faqContent: [
        'P: ¿Hacéis cortes sin cita? R: Intentamos atender, pero recomendamos reservar.',
        'P: ¿Cuánto cuesta un corte? R: Corte señora desde 25€, caballero desde 15€.',
        'P: ¿Hacéis mechas? R: Sí, mechas californianas, babylights y balayage.',
      ].join('\n'),
      ownerEmail: 'luna@chatiro.dev',
      messagesPerMonth: PLAN_LIMITS.FREE_TRIAL,
    },
    {
      name: 'Clínica Dental Sonríe',
      slug: 'clinica-dental-sonrie',
      ownerId,
      plan: 'STARTER',
      status: 'ACTIVE',
      botName: 'Dr. Bot',
      language: 'es',
      sector: 'salud',
      welcomeMessage: '¡Bienvenido a Clínica Dental Sonríe! Soy tu asistente virtual. ¿En qué puedo ayudarte?',
      businessDescription: 'Clínica dental moderna en Valencia. Implantes, ortodoncia invisible, blanqueamiento y odontología general.',
      businessHours: {
        monday: { open: '09:00', close: '19:00', closed: false },
        tuesday: { open: '09:00', close: '19:00', closed: false },
        wednesday: { open: '09:00', close: '19:00', closed: false },
        thursday: { open: '09:00', close: '19:00', closed: false },
        friday: { open: '09:00', close: '15:00', closed: false },
        saturday: { open: '00:00', close: '00:00', closed: true },
        sunday: { open: '00:00', close: '00:00', closed: true },
      },
      faqContent: [
        'P: ¿Primera consulta es gratis? R: Sí, la primera revisión y diagnóstico es gratuita.',
        'P: ¿Aceptáis seguro dental? R: Trabajamos con las principales aseguradoras.',
        'P: ¿Cuánto dura un blanqueamiento? R: El tratamiento dura aproximadamente 1 hora.',
      ].join('\n'),
      ownerEmail: 'dental@chatiro.dev',
      messagesPerMonth: PLAN_LIMITS.STARTER,
    },
    {
      name: 'Gimnasio PowerFit',
      slug: 'gimnasio-powerfit',
      ownerId,
      plan: 'PROFESSIONAL',
      status: 'ACTIVE',
      botName: 'Coach Bot',
      language: 'es',
      sector: 'fitness',
      welcomeMessage: '¡Hey! Soy el asistente de PowerFit. ¿Quieres info sobre nuestras clases o tarifas?',
      businessDescription: 'Gimnasio y centro deportivo en Sevilla. Musculación, clases dirigidas, crossfit, piscina y spa.',
      businessHours: {
        monday: { open: '06:30', close: '22:00', closed: false },
        tuesday: { open: '06:30', close: '22:00', closed: false },
        wednesday: { open: '06:30', close: '22:00', closed: false },
        thursday: { open: '06:30', close: '22:00', closed: false },
        friday: { open: '06:30', close: '22:00', closed: false },
        saturday: { open: '08:00', close: '14:00', closed: false },
        sunday: { open: '09:00', close: '13:00', closed: false },
      },
      faqContent: [
        'P: ¿Cuánto cuesta la cuota? R: Desde 29,90€/mes sin permanencia.',
        'P: ¿Tenéis piscina? R: Sí, piscina climatizada de 25m y zona de spa.',
        'P: ¿Hay parking? R: Sí, parking gratuito para socios.',
        'P: ¿Puedo ir a probar? R: Sí, ofrecemos un día de prueba gratuito.',
      ].join('\n'),
      ownerEmail: 'powerfit@chatiro.dev',
      messagesPerMonth: PLAN_LIMITS.PROFESSIONAL,
    },
    {
      name: 'Hotel Costa Azul',
      slug: 'hotel-costa-azul',
      ownerId,
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      botName: 'Concierge',
      language: 'es',
      sector: 'hosteleria',
      welcomeMessage: '¡Bienvenido al Hotel Costa Azul! Soy su concierge virtual. ¿En qué puedo asistirle?',
      businessDescription: 'Hotel boutique 4 estrellas en Marbella. 80 habitaciones, restaurante, piscina infinity, spa y salón de eventos.',
      businessHours: {
        monday: { open: '00:00', close: '23:59', closed: false },
        tuesday: { open: '00:00', close: '23:59', closed: false },
        wednesday: { open: '00:00', close: '23:59', closed: false },
        thursday: { open: '00:00', close: '23:59', closed: false },
        friday: { open: '00:00', close: '23:59', closed: false },
        saturday: { open: '00:00', close: '23:59', closed: false },
        sunday: { open: '00:00', close: '23:59', closed: false },
      },
      faqContent: [
        'P: ¿A qué hora es el check-in? R: Check-in a partir de las 15:00, check-out antes de las 12:00.',
        'P: ¿Aceptáis mascotas? R: Sí, admitimos mascotas pequeñas con suplemento de 20€/noche.',
        'P: ¿Tenéis traslado al aeropuerto? R: Sí, servicio de transfer privado por 45€.',
        'P: ¿El desayuno está incluido? R: Depende de la tarifa. El buffet desayuno cuesta 18€.',
        'P: ¿Tienen salón de eventos? R: Sí, salón para hasta 200 personas con equipamiento audiovisual.',
      ].join('\n'),
      ownerEmail: 'hotel@chatiro.dev',
      messagesPerMonth: PLAN_LIMITS.ENTERPRISE,
    },
  ];
}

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
