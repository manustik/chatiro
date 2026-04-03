export interface SectorTemplate {
  sector: string;
  label: string;
  botName: string;
  welcomeMessage: string;
  businessDescription: string;
  faqContent: string;
  businessHours: Record<string, { open: string; close: string; closed?: boolean }>;
}

export const SECTOR_TEMPLATES: Record<string, SectorTemplate> = {
  peluqueria: {
    sector: 'peluqueria',
    label: 'Peluqueria / Estetica',
    botName: 'Asistente de Belleza',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro salon. Puedo ayudarte a conocer nuestros servicios, consultar disponibilidad o agendar una cita. En que te puedo ayudar?',
    businessDescription:
      'Salon de belleza y estetica con servicios de corte, color, peinados, manicura, pedicura y tratamientos capilares.',
    faqContent: `Servicios principales:
- Corte de cabello (hombre/mujer)
- Coloracion y mechas
- Peinados para eventos
- Manicura y pedicura
- Tratamientos capilares
- Depilacion

Preguntas frecuentes:
- Necesito cita previa? Si, recomendamos reservar con anticipacion.
- Aceptan tarjeta? Si, aceptamos efectivo y tarjeta.
- Tienen parking? Consulta con nosotros la ubicacion y opciones de aparcamiento.
- Cuanto dura una sesion de color? Aproximadamente 2 horas dependiendo del servicio.`,
    businessHours: {
      lunes: { open: '09:00', close: '20:00' },
      martes: { open: '09:00', close: '20:00' },
      miercoles: { open: '09:00', close: '20:00' },
      jueves: { open: '09:00', close: '20:00' },
      viernes: { open: '09:00', close: '20:00' },
      sabado: { open: '09:00', close: '14:00' },
      domingo: { open: '00:00', close: '00:00', closed: true },
    },
  },

  clinica_dental: {
    sector: 'clinica_dental',
    label: 'Clinica Dental',
    botName: 'Asistente Dental',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestra clinica dental. Puedo ayudarte a pedir cita, conocer nuestros tratamientos o resolver tus dudas. En que puedo ayudarte?',
    businessDescription:
      'Clinica dental con servicios de odontologia general, ortodoncia, implantes, estetica dental y urgencias bucodentales.',
    faqContent: `Servicios principales:
- Limpieza y revision dental
- Empastes y endodoncias
- Ortodoncia (brackets e invisible)
- Implantes dentales
- Blanqueamiento dental
- Extracciones y cirugia oral
- Protesis dentales

Preguntas frecuentes:
- Cada cuanto debo hacerme una revision? Recomendamos al menos una vez al ano.
- Trabajan con seguros dentales? Si, trabajamos con las principales aseguradoras. Consultanos tu caso.
- Las urgencias tienen cita previa? No, atendemos urgencias sin cita en horario de consulta.
- Cuanto dura un blanqueamiento? La sesion en clinica dura aproximadamente 1 hora.`,
    businessHours: {
      lunes: { open: '09:00', close: '20:00' },
      martes: { open: '09:00', close: '20:00' },
      miercoles: { open: '09:00', close: '20:00' },
      jueves: { open: '09:00', close: '20:00' },
      viernes: { open: '09:00', close: '17:00' },
      sabado: { open: '09:00', close: '14:00' },
      domingo: { open: '00:00', close: '00:00', closed: true },
    },
  },

  restaurante: {
    sector: 'restaurante',
    label: 'Restaurante',
    botName: 'Asistente del Restaurante',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro restaurante. Puedo ayudarte a hacer una reserva, consultar el menu o resolver cualquier duda. Que necesitas?',
    businessDescription:
      'Restaurante con servicio de comidas y cenas, menu del dia, carta variada, opciones para eventos y celebraciones.',
    faqContent: `Servicios principales:
- Menu del dia
- Carta a la carta
- Reservas para grupos
- Eventos y celebraciones
- Comida para llevar
- Servicio a domicilio

Preguntas frecuentes:
- Necesito reservar mesa? Para grupos de mas de 4 personas recomendamos reservar.
- Tienen opciones vegetarianas/veganas? Si, contamos con opciones para todos los gustos.
- Hacen eventos privados? Si, disponemos de salon privado para eventos.
- Cual es el horario del menu del dia? De lunes a viernes en horario de comida.`,
    businessHours: {
      lunes: { open: '12:00', close: '23:30' },
      martes: { open: '12:00', close: '23:30' },
      miercoles: { open: '12:00', close: '23:30' },
      jueves: { open: '12:00', close: '23:30' },
      viernes: { open: '12:00', close: '00:00' },
      sabado: { open: '12:00', close: '00:00' },
      domingo: { open: '12:00', close: '16:00' },
    },
  },

  gimnasio: {
    sector: 'gimnasio',
    label: 'Gimnasio / Centro Deportivo',
    botName: 'Asistente Fitness',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro centro deportivo. Puedo informarte sobre tarifas, horarios de clases o ayudarte a inscribirte. En que te ayudo?',
    businessDescription:
      'Gimnasio y centro deportivo con sala de musculacion, clases dirigidas, entrenamiento personal y zona de cardio.',
    faqContent: `Servicios principales:
- Sala de musculacion
- Clases dirigidas (spinning, yoga, pilates, crossfit)
- Entrenamiento personal
- Zona de cardio
- Vestuarios con taquillas y duchas
- Valoracion fisica inicial

Preguntas frecuentes:
- Puedo ir a probar antes de apuntarme? Si, ofrecemos un dia de prueba gratuito.
- Hay permanencia? Depende de la tarifa elegida. Consultanos las opciones.
- Necesito reservar para las clases? Si, las clases tienen aforo limitado y se reservan por la app.
- Tienen horario ininterrumpido? Si, abrimos de forma continuada en nuestro horario.`,
    businessHours: {
      lunes: { open: '07:00', close: '22:00' },
      martes: { open: '07:00', close: '22:00' },
      miercoles: { open: '07:00', close: '22:00' },
      jueves: { open: '07:00', close: '22:00' },
      viernes: { open: '07:00', close: '21:00' },
      sabado: { open: '09:00', close: '14:00' },
      domingo: { open: '09:00', close: '14:00' },
    },
  },

  hotel: {
    sector: 'hotel',
    label: 'Hotel / Alojamiento',
    botName: 'Asistente del Hotel',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro hotel. Puedo ayudarte con disponibilidad, tarifas, servicios o cualquier consulta sobre tu estancia. En que puedo ayudarte?',
    businessDescription:
      'Hotel con habitaciones individuales, dobles y suites, servicio de recepcion 24h, desayuno buffet y servicios complementarios.',
    faqContent: `Servicios principales:
- Habitaciones individuales, dobles y suites
- Desayuno buffet
- Recepcion 24 horas
- WiFi gratuito
- Servicio de lavanderia
- Parking privado
- Sala de reuniones

Preguntas frecuentes:
- A que hora es el check-in / check-out? Check-in a partir de las 14:00, check-out antes de las 12:00.
- Admiten mascotas? Consultanos disponibilidad para alojamiento pet-friendly.
- El desayuno esta incluido? Depende de la tarifa. Consultanos las opciones.
- Tienen servicio de transfer al aeropuerto? Si, bajo reserva previa con coste adicional.`,
    businessHours: {
      lunes: { open: '00:00', close: '23:59' },
      martes: { open: '00:00', close: '23:59' },
      miercoles: { open: '00:00', close: '23:59' },
      jueves: { open: '00:00', close: '23:59' },
      viernes: { open: '00:00', close: '23:59' },
      sabado: { open: '00:00', close: '23:59' },
      domingo: { open: '00:00', close: '23:59' },
    },
  },

  taller: {
    sector: 'taller',
    label: 'Taller Mecanico',
    botName: 'Asistente del Taller',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro taller. Puedo ayudarte a pedir cita, consultar sobre reparaciones o resolver tus dudas. En que te puedo ayudar?',
    businessDescription:
      'Taller mecanico con servicios de mecanica general, electricidad del automovil, neumaticos, ITV y mantenimiento preventivo.',
    faqContent: `Servicios principales:
- Revision y mantenimiento general
- Cambio de aceite y filtros
- Neumaticos (cambio, equilibrado, alineacion)
- Frenos y suspension
- Electricidad y diagnosis
- Pre-ITV e ITV
- Aire acondicionado
- Chapa y pintura

Preguntas frecuentes:
- Necesito cita previa? Recomendamos pedir cita, pero atendemos urgencias sin cita.
- Dan presupuesto antes de reparar? Si, siempre damos presupuesto previo sin compromiso.
- Tienen vehiculo de sustitucion? Bajo disponibilidad y para reparaciones largas. Consultanos.
- Trabajan con todas las marcas? Si, somos multimarca.`,
    businessHours: {
      lunes: { open: '08:30', close: '18:30' },
      martes: { open: '08:30', close: '18:30' },
      miercoles: { open: '08:30', close: '18:30' },
      jueves: { open: '08:30', close: '18:30' },
      viernes: { open: '08:30', close: '17:00' },
      sabado: { open: '09:00', close: '13:00' },
      domingo: { open: '00:00', close: '00:00', closed: true },
    },
  },

  academia: {
    sector: 'academia',
    label: 'Academia / Centro de Formacion',
    botName: 'Asistente Academico',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro centro de formacion. Puedo informarte sobre cursos, horarios, precios o ayudarte con la matriculacion. En que te ayudo?',
    businessDescription:
      'Centro de formacion con cursos presenciales y online, clases de refuerzo, preparacion de examenes y formacion profesional.',
    faqContent: `Servicios principales:
- Clases de refuerzo (primaria, ESO, bachillerato)
- Preparacion de examenes oficiales
- Idiomas (ingles, frances, aleman)
- Informatica y programacion
- Oposiciones
- Formacion para empresas

Preguntas frecuentes:
- Puedo asistir a una clase de prueba? Si, ofrecemos una clase de prueba gratuita.
- Las clases son individuales o en grupo? Ambas modalidades. Los grupos son reducidos (maximo 8 alumnos).
- Emiten certificado al finalizar? Si, entregamos certificado de aprovechamiento.
- Tienen clases online? Si, ofrecemos modalidad presencial, online y mixta.`,
    businessHours: {
      lunes: { open: '09:00', close: '21:00' },
      martes: { open: '09:00', close: '21:00' },
      miercoles: { open: '09:00', close: '21:00' },
      jueves: { open: '09:00', close: '21:00' },
      viernes: { open: '09:00', close: '20:00' },
      sabado: { open: '09:00', close: '14:00' },
      domingo: { open: '00:00', close: '00:00', closed: true },
    },
  },

  consultorio: {
    sector: 'consultorio',
    label: 'Consultorio Medico',
    botName: 'Asistente Medico',
    welcomeMessage:
      'Hola! Bienvenido/a a nuestro consultorio. Puedo ayudarte a pedir cita, consultar especialidades disponibles o resolver tus dudas. En que puedo ayudarte?',
    businessDescription:
      'Consultorio medico con atencion en medicina general, pediatria, dermatologia y especialidades medicas. Atencion personalizada con cita previa.',
    faqContent: `Servicios principales:
- Medicina general
- Pediatria
- Dermatologia
- Ginecologia
- Traumatologia
- Analisis clinicos
- Ecografias y pruebas diagnosticas

Preguntas frecuentes:
- Necesito cita previa? Si, todas las consultas son con cita previa.
- Trabajan con seguros medicos? Si, trabajamos con las principales aseguradoras. Consultanos tu poliza.
- Atienden urgencias? Atendemos urgencias leves en horario de consulta. Para urgencias graves recomendamos acudir a urgencias hospitalarias.
- Cuanto tarda en llegar los resultados de analiticas? Normalmente entre 24 y 48 horas laborables.`,
    businessHours: {
      lunes: { open: '08:00', close: '20:00' },
      martes: { open: '08:00', close: '20:00' },
      miercoles: { open: '08:00', close: '20:00' },
      jueves: { open: '08:00', close: '20:00' },
      viernes: { open: '08:00', close: '15:00' },
      sabado: { open: '09:00', close: '13:00' },
      domingo: { open: '00:00', close: '00:00', closed: true },
    },
  },
};
