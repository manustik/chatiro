import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-restaurante' },
    update: {},
    create: {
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
    },
  });

  console.log(`Created tenant: ${tenant.name} (${tenant.slug})`);

  const tools = [
    {
      name: 'get_business_info',
      description:
        'Search the business knowledge base for information about services, prices, policies, etc.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'The search query about the business',
          },
        },
        required: ['query'],
      },
    },
    {
      name: 'get_business_hours',
      description:
        'Get the business opening hours, location, and contact information.',
      parameters: {
        type: 'object',
        properties: {
          day: {
            type: 'string',
            description:
              'Specific day to check (e.g., "monday", "tomorrow"). If not provided, returns all days.',
          },
        },
      },
    },
    {
      name: 'collect_lead',
      description:
        'Capture contact information from an interested customer (lead).',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Customer name' },
          email: { type: 'string', description: 'Customer email' },
          phone: { type: 'string', description: 'Customer phone number' },
          interest: {
            type: 'string',
            description: 'What the customer is interested in',
          },
        },
        required: ['name'],
      },
    },
    {
      name: 'book_appointment',
      description: 'Register a reservation or appointment request.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Customer name' },
          date: { type: 'string', description: 'Requested date' },
          time: { type: 'string', description: 'Requested time' },
          service: {
            type: 'string',
            description: 'Service or type of reservation',
          },
          phone: { type: 'string', description: 'Customer phone' },
        },
        required: ['name'],
      },
    },
    {
      name: 'send_notification',
      description: 'Send a notification email to the business owner.',
      parameters: {
        type: 'object',
        properties: {
          subject: { type: 'string', description: 'Notification subject' },
          message: { type: 'string', description: 'Notification message' },
        },
        required: ['subject', 'message'],
      },
    },
  ];

  for (const tool of tools) {
    await prisma.tenantTool.upsert({
      where: {
        tenantId_name: { tenantId: tenant.id, name: tool.name },
      },
      update: {},
      create: {
        tenantId: tenant.id,
        ...tool,
      },
    });
    console.log(`  Tool: ${tool.name}`);
  }

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
