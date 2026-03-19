import { PrismaClient } from '@prisma/client';
import { logger } from '../lib/logger';

interface ConversationSeed {
  phoneNumber: string;
  contactName: string;
  unreadCount: number;
  handedOffToAgent?: boolean;
  messages: {
    direction: 'incoming' | 'outgoing';
    content: string;
    aiResponse: boolean;
    minutesAgo: number;
  }[];
}

const CONVERSATIONS_BY_SLUG: Record<string, ConversationSeed[]> = {
  'peluqueria-luna': [
    {
      phoneNumber: '34611222333',
      contactName: 'Ana Martín',
      unreadCount: 2,
      messages: [
        { direction: 'incoming', content: 'Hola, quiero pedir cita para mechas californianas', aiResponse: false, minutesAgo: 45 },
        { direction: 'outgoing', content: '¡Hola Ana! Claro, tenemos disponibilidad esta semana. Las mechas californianas tienen un precio desde 65€. ¿Qué día te vendría bien?', aiResponse: true, minutesAgo: 44 },
        { direction: 'incoming', content: '¿Tenéis hueco el viernes por la tarde?', aiResponse: false, minutesAgo: 10 },
        { direction: 'incoming', content: 'Sobre las 17:00 si puede ser', aiResponse: false, minutesAgo: 9 },
      ],
    },
    {
      phoneNumber: '34622333444',
      contactName: 'Luis Fernández',
      unreadCount: 0,
      messages: [
        { direction: 'incoming', content: '¿Cuánto cuesta un corte de caballero?', aiResponse: false, minutesAgo: 180 },
        { direction: 'outgoing', content: 'El corte de caballero es desde 15€. ¿Te gustaría reservar una cita?', aiResponse: true, minutesAgo: 179 },
        { direction: 'incoming', content: 'Vale, para mañana a las 11 si puede ser', aiResponse: false, minutesAgo: 175 },
        { direction: 'outgoing', content: '¡Perfecto! Te he reservado cita para mañana a las 11:00. Te esperamos, Luis.', aiResponse: true, minutesAgo: 174 },
      ],
    },
  ],
  'clinica-dental-sonrie': [
    {
      phoneNumber: '34633444555',
      contactName: 'Carmen Ruiz',
      unreadCount: 1,
      messages: [
        { direction: 'incoming', content: 'Buenos días, me gustaría información sobre ortodoncia invisible', aiResponse: false, minutesAgo: 120 },
        { direction: 'outgoing', content: 'Buenos días Carmen. La ortodoncia invisible (Invisalign) tiene un precio desde 2.500€ dependiendo del caso. Incluimos revisiones mensuales y retenedores. ¿Le gustaría agendar una primera consulta gratuita?', aiResponse: true, minutesAgo: 119 },
        { direction: 'incoming', content: 'Sí, ¿qué días tienen disponibles?', aiResponse: false, minutesAgo: 60 },
        { direction: 'outgoing', content: 'Tenemos disponibilidad de lunes a jueves por las mañanas y tardes. ¿Le viene bien algún día de esta semana?', aiResponse: true, minutesAgo: 59 },
        { direction: 'incoming', content: 'El miércoles por la mañana perfecto', aiResponse: false, minutesAgo: 30 },
      ],
    },
    {
      phoneNumber: '34644555666',
      contactName: 'Roberto García',
      unreadCount: 0,
      messages: [
        { direction: 'incoming', content: '¿La primera consulta es gratis?', aiResponse: false, minutesAgo: 300 },
        { direction: 'outgoing', content: '¡Sí! La primera revisión y diagnóstico es totalmente gratuita. ¿Quiere que le agendemos una cita?', aiResponse: true, minutesAgo: 299 },
        { direction: 'incoming', content: 'Genial, gracias. Ya os llamo para concretar día.', aiResponse: false, minutesAgo: 295 },
      ],
    },
  ],
  'gimnasio-powerfit': [
    {
      phoneNumber: '34655666777',
      contactName: 'Juan García',
      unreadCount: 3,
      messages: [
        { direction: 'incoming', content: 'Hola, quiero información sobre las clases de spinning', aiResponse: false, minutesAgo: 30 },
        { direction: 'outgoing', content: '¡Hola Juan! Tenemos clases de spinning de lunes a viernes a las 8:00, 10:00, 17:00 y 19:00. ¿Qué horario te vendría mejor?', aiResponse: true, minutesAgo: 29 },
        { direction: 'incoming', content: 'El de las 19:00 me viene perfecto. ¿Cuánto cuesta la mensualidad?', aiResponse: false, minutesAgo: 15 },
        { direction: 'outgoing', content: 'La mensualidad con acceso a todas las clases grupales es de 45€/mes. También tenemos una oferta de 35€/mes si contratas el plan anual. ¿Te gustaría reservar una clase de prueba gratuita?', aiResponse: true, minutesAgo: 14 },
        { direction: 'incoming', content: 'Sí, me gustaría probar primero. ¿Puedo ir mañana?', aiResponse: false, minutesAgo: 2 },
      ],
    },
    {
      phoneNumber: '34666777888',
      contactName: 'María López',
      unreadCount: 0,
      messages: [
        { direction: 'incoming', content: 'Buenas tardes, ¿tienen entrenamiento personal?', aiResponse: false, minutesAgo: 120 },
        { direction: 'outgoing', content: '¡Buenas tardes María! Sí, ofrecemos sesiones de entrenamiento personal con nuestros instructores certificados. Las sesiones son de 1 hora y el precio es 30€/sesión o pack de 10 sesiones por 250€.', aiResponse: true, minutesAgo: 119 },
        { direction: 'incoming', content: 'Perfecto, gracias por la información. Voy a pensarlo.', aiResponse: false, minutesAgo: 15 },
        { direction: 'outgoing', content: '¡De nada! Cuando quieras puedes escribirnos para agendar tu primera sesión. ¡Que tengas buen día!', aiResponse: true, minutesAgo: 14 },
      ],
    },
    {
      phoneNumber: '34677888999',
      contactName: 'Pedro Sánchez',
      unreadCount: 1,
      handedOffToAgent: true,
      messages: [
        { direction: 'incoming', content: '¿Cuál es el horario del gimnasio?', aiResponse: false, minutesAgo: 60 },
        { direction: 'outgoing', content: 'Nuestro horario es de lunes a viernes de 6:30 a 22:00, sábados de 8:00 a 14:00 y domingos de 9:00 a 13:00.', aiResponse: true, minutesAgo: 59 },
        { direction: 'incoming', content: '¿Abren los festivos?', aiResponse: false, minutesAgo: 45 },
        { direction: 'outgoing', content: 'Los festivos abrimos de 9:00 a 14:00, excepto Navidad y Año Nuevo que cerramos.', aiResponse: true, minutesAgo: 44 },
        { direction: 'incoming', content: 'Tengo un problema con mi tarjeta de socio, ¿puedo hablar con alguien?', aiResponse: false, minutesAgo: 5 },
      ],
    },
  ],
  'hotel-costa-azul': [
    {
      phoneNumber: '34688999000',
      contactName: 'Sophie Martin',
      unreadCount: 2,
      messages: [
        { direction: 'incoming', content: 'Hello, I would like to book a double room for next weekend', aiResponse: false, minutesAgo: 90 },
        { direction: 'outgoing', content: 'Hello Sophie! Welcome to Hotel Costa Azul. We have availability for next weekend. Our double rooms start from 120€/night including breakfast. Would you like to proceed with the reservation?', aiResponse: true, minutesAgo: 89 },
        { direction: 'incoming', content: 'Yes please, Friday to Sunday. Do you have sea view rooms?', aiResponse: false, minutesAgo: 20 },
        { direction: 'incoming', content: 'Also, is the spa included?', aiResponse: false, minutesAgo: 19 },
      ],
    },
    {
      phoneNumber: '34699000111',
      contactName: 'Miguel Torres',
      unreadCount: 0,
      messages: [
        { direction: 'incoming', content: '¿Tienen disponibilidad para un evento corporativo de 50 personas?', aiResponse: false, minutesAgo: 240 },
        { direction: 'outgoing', content: '¡Por supuesto! Nuestro salón de eventos tiene capacidad para hasta 200 personas. Incluimos equipamiento audiovisual, wifi de alta velocidad y servicio de catering. ¿Le gustaría que le enviemos un presupuesto personalizado?', aiResponse: true, minutesAgo: 239 },
        { direction: 'incoming', content: 'Sí, sería para el 15 de abril. Medio día con almuerzo incluido.', aiResponse: false, minutesAgo: 235 },
        { direction: 'outgoing', content: 'Perfecto, tomo nota. Le prepararemos un presupuesto para 50 personas, medio día con almuerzo buffet para el 15 de abril. Se lo enviaremos por email en las próximas 24 horas. ¿Podría facilitarme su email?', aiResponse: true, minutesAgo: 234 },
        { direction: 'incoming', content: 'miguel.torres@empresa.com', aiResponse: false, minutesAgo: 230 },
        { direction: 'outgoing', content: '¡Gracias Miguel! Le enviaremos el presupuesto a miguel.torres@empresa.com. Si tiene cualquier otra consulta, no dude en escribirnos.', aiResponse: true, minutesAgo: 229 },
      ],
    },
    {
      phoneNumber: '34600111222',
      contactName: 'Laura Vega',
      unreadCount: 0,
      handedOffToAgent: true,
      messages: [
        { direction: 'incoming', content: 'Hola, estoy alojada en la habitación 302 y el aire acondicionado no funciona', aiResponse: false, minutesAgo: 35 },
        { direction: 'outgoing', content: 'Lamento mucho la molestia, Laura. Voy a notificar a nuestro equipo de mantenimiento inmediatamente. ¿Le importaría si pasamos en los próximos 15 minutos a revisarlo?', aiResponse: true, minutesAgo: 34 },
        { direction: 'incoming', content: 'Sí, estoy en la habitación ahora', aiResponse: false, minutesAgo: 33 },
        { direction: 'outgoing', content: 'Hola Laura, soy Carlos de recepción. Ya está el técnico en camino a su habitación. Disculpe las molestias.', aiResponse: false, minutesAgo: 30 },
      ],
    },
  ],
};

export async function seedConversations(
  prisma: PrismaClient,
  tenants: { id: string; slug: string }[],
): Promise<void> {
  logger.section('Creando conversaciones y mensajes');

  let totalConvs = 0;
  let totalMsgs = 0;

  for (const tenant of tenants) {
    const conversations = CONVERSATIONS_BY_SLUG[tenant.slug];
    if (!conversations) continue;

    for (const conv of conversations) {
      const conversation = await prisma.whatsAppConversation.create({
        data: {
          tenantId: tenant.id,
          phoneNumber: conv.phoneNumber,
          contactName: conv.contactName,
          unreadCount: conv.unreadCount,
          status: 'open',
          handedOffToAgent: conv.handedOffToAgent ?? false,
          lastAgentResponseAt: conv.handedOffToAgent ? new Date() : null,
          lastMessageAt: new Date(Date.now() - conv.messages[conv.messages.length - 1].minutesAgo * 60000),
        },
      });
      totalConvs++;

      for (const msg of conv.messages) {
        const messageId = `seed-${tenant.slug}-${conv.phoneNumber}-${msg.minutesAgo}-${Math.random().toString(36).slice(2, 8)}`;
        await prisma.whatsAppMessageLog.create({
          data: {
            conversationId: conversation.id,
            messageId,
            direction: msg.direction,
            content: msg.content,
            messageType: 'text',
            aiResponse: msg.aiResponse,
            createdAt: new Date(Date.now() - msg.minutesAgo * 60000),
          },
        });
        totalMsgs++;
      }

      logger.success(`${conv.contactName} (${conv.phoneNumber}) — ${conv.messages.length} msgs`);
    }
  }

  logger.info(`Total: ${totalConvs} conversaciones, ${totalMsgs} mensajes`);
}
