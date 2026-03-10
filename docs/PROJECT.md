# Chatiro — Documentación del proyecto

> **Chatiro** es una plataforma SaaS que permite a cualquier negocio crear un bot de WhatsApp
> con inteligencia artificial en minutos. El cliente se registra, paga, conecta su número
> escaneando un QR y tiene un asistente virtual funcionando al instante.

---

## Índice

1. [Qué es Chatiro](#1-qué-es-chatiro)
2. [Problema que resuelve](#2-problema-que-resuelve)
3. [Cómo funciona](#3-cómo-funciona)
4. [Planes y precios](#4-planes-y-precios)
5. [Capacidades del bot (Tools)](#5-capacidades-del-bot-tools)
6. [Arquitectura técnica](#6-arquitectura-técnica)
7. [Flujo del usuario](#7-flujo-del-usuario)
8. [Flujo de un mensaje](#8-flujo-de-un-mensaje)
9. [Infraestructura](#9-infraestructura)
10. [Stack tecnológico](#10-stack-tecnológico)
11. [Modelo de datos](#11-modelo-de-datos)
12. [Integraciones externas](#12-integraciones-externas)
13. [Seguridad y cumplimiento](#13-seguridad-y-cumplimiento)
14. [Estructura del repositorio](#14-estructura-del-repositorio)
15. [Desarrollo local](#15-desarrollo-local)
16. [Despliegue](#16-despliegue)
17. [Roadmap](#17-roadmap)
18. [Documentos relacionados](#18-documentos-relacionados)
19. [Glosario](#19-glosario)

---

## 1. Qué es Chatiro

Chatiro es un servicio B2B SaaS dirigido al mercado español que automatiza la atención al
cliente por WhatsApp usando inteligencia artificial.

**En una frase:** _"Tu negocio, atendido 24/7 por WhatsApp con IA."_

### Datos clave

| Campo | Valor |
|-------|-------|
| Nombre | Chatiro |
| Tipo | SaaS B2B |
| Mercado inicial | España |
| Idioma principal | Español |
| Fundador | Solo founder (indie hacker) |
| Origen técnico | Evolución del proyecto Euromoto (bot Talaria) |
| Estado | En desarrollo (MVP) |

### Qué NO es Chatiro

- No es un chatbot builder drag-and-drop (tipo ManyChat o Landbot)
- No es una plataforma de marketing masivo por WhatsApp
- No requiere conocimientos técnicos del cliente
- No provee números de teléfono — el cliente usa el suyo

---

## 2. Problema que resuelve

### Para el negocio pequeño / autónomo

Los negocios pequeños en España (restaurantes, clínicas, peluquerías, talleres, tiendas)
reciben decenas de mensajes de WhatsApp al día con preguntas repetitivas:

- "¿A qué hora abrís?"
- "¿Cuánto cuesta X?"
- "¿Tenéis disponibilidad el viernes?"
- "¿Hacéis envíos?"

El dueño no puede responder a todo mientras trabaja. Las respuestas tardan, los clientes
se van a la competencia, y se pierden ventas.

### La solución de Chatiro

Un bot de IA que:
1. Responde automáticamente con información real del negocio (horarios, precios, servicios)
2. Captura leads (nombre, email, teléfono de clientes interesados)
3. Gestiona solicitudes de cita/reserva
4. Escala a un humano cuando es necesario
5. Funciona 24/7 sin intervención

### Competidores y diferenciación

| Competidor | Precio | Diferencia con Chatiro |
|------------|--------|----------------------|
| WATI | Desde 49$/mes | Requiere Meta Business API, setup complejo |
| Tidio | Desde 29$/mes | Enfocado en web chat, WhatsApp es add-on |
| Landbot | Desde 40€/mes | Builder visual, curva de aprendizaje |
| ManyChat | Desde 15$/mes | Marketing masivo, no conversacional |
| Respond.io | Desde 99$/mes | Enterprise, overkill para PYMEs |
| **Chatiro** | **Desde 29€/mes** | **Zero-config, IA conversacional real, 5 min setup** |

**Ventaja competitiva:** el cliente no configura flujos, no diseña árboles de decisión, no
necesita API de Meta. Escanea un QR, sube su info y el bot funciona. La IA se encarga del resto.

---

## 3. Cómo funciona

### Vista de 30 segundos

```
1. Te registras en chatiro.com
2. Eliges un plan (Starter 29€/mes o Professional 79€/mes)
3. Rellenas datos de tu negocio (nombre, horarios, FAQ)
4. Escaneas un QR con tu WhatsApp
5. Tu bot está activo — responde a tus clientes 24/7
```

### Vista técnica (simplificada)

```
Cliente envía WhatsApp
     │
     ▼
Evolution API (recibe el mensaje)
     │
     ▼
Chatiro Platform (identifica tenant, valida, routea)
     │
     ▼
Bot Engine (carga config del tenant, llama a IA con tools)
     │
     ▼
Nucleus AI Service (genera respuesta con GPT-4o-mini)
     │
     ▼
Evolution API (envía respuesta por WhatsApp)
     │
     ▼
Cliente recibe la respuesta
```

---

## 4. Planes y precios

### Starter — 29€/mes
**Para:** autónomos y negocios pequeños (1 persona)

- 1.000 mensajes/mes
- 1 bot WhatsApp
- Modelo IA: GPT-4o-mini
- 5 tools incluidas (FAQ, horarios, leads, citas, notificaciones)
- Handoff a humano vía WhatsApp Web (el dueño responde directamente)
- Soporte por email

### Professional — 79€/mes
**Para:** PYMEs con equipo de soporte (2-5 personas)

- 5.000 mensajes/mes
- 1 bot WhatsApp
- Todo lo de Starter
- Panel de agentes Chatwoot (multi-agente, métricas, colas)
- Tool transfer_to_agent (transferencia limpia a agente humano)
- Custom system prompt
- Soporte por email + chat

### Enterprise — 199€/mes (futuro)
**Para:** empresas con soporte dedicado

- Mensajes ilimitados
- Múltiples bots WhatsApp
- Todo lo de Professional
- Modelo IA premium (GPT-4o / Claude)
- Búsqueda web en tiempo real
- Custom webhooks (integración con CRM/ERP)
- API pública
- Soporte prioritario

---

## 5. Capacidades del bot (Tools)

El bot utiliza "tools" (funciones que la IA puede invocar) para realizar acciones concretas.

### Tools del plan Starter

#### `get_business_info`
- **Qué hace:** busca información del negocio usando RAG (Retrieval Augmented Generation)
- **Cuándo se usa:** "¿Cuánto cuesta una limpieza dental?", "¿Hacéis envíos?"
- **Cómo funciona:** busca en la base de conocimiento del tenant (ChromaDB) indexada con la info que el cliente subió (FAQ, documentos, texto libre)
- **Datos de entrada:** `{ query: string, topic?: string }`

#### `get_business_hours`
- **Qué hace:** devuelve horarios, ubicación y datos de contacto
- **Cuándo se usa:** "¿A qué hora abrís?", "¿Dónde estáis?"
- **Cómo funciona:** lee los horarios configurados en la DB del tenant
- **Datos de entrada:** `{ day?: string }`

#### `collect_lead`
- **Qué hace:** captura datos de un cliente potencial
- **Cuándo se usa:** "Me interesa, contactadme", "Quiero más información"
- **Cómo funciona:** la IA pide nombre, email y/o teléfono al usuario, los guarda en DB y notifica al dueño
- **Datos de entrada:** `{ name: string, email?: string, phone?: string, interest?: string }`

#### `book_appointment`
- **Qué hace:** registra una solicitud de cita/reserva
- **Cuándo se usa:** "Quiero reservar para el viernes", "¿Tenéis hueco mañana?"
- **Cómo funciona:** captura fecha, hora y servicio deseado, guarda la solicitud y notifica al dueño. En el MVP NO se integra con Google Calendar — es una solicitud que el dueño confirma manualmente
- **Datos de entrada:** `{ date?: string, time?: string, service?: string, name: string, phone?: string }`

#### `send_notification`
- **Qué hace:** envía un email de notificación al dueño del negocio
- **Cuándo se usa:** cuando ocurre algo que requiere atención (lead caliente, solicitud urgente)
- **Cómo funciona:** envía email vía servicio de email transaccional (Resend/Brevo)
- **Datos de entrada:** `{ subject: string, message: string }`

### Tools del plan Professional

#### `transfer_to_agent`
- **Qué hace:** transfiere la conversación a un agente humano en Chatwoot
- **Cuándo se usa:** "Quiero hablar con alguien", o cuando el bot no puede resolver
- **Cómo funciona:** crea/actualiza conversación en Chatwoot, marca `handedOffToAgent = true`, el bot se silencia hasta que el agente resuelve
- **Datos de entrada:** `{ reason?: string }`

### Tools del plan Enterprise (futuro)

#### `web_search`
- **Qué hace:** busca información en internet en tiempo real
- **Cuándo se usa:** preguntas que requieren datos actualizados no disponibles en la base del negocio

#### `custom_webhook`
- **Qué hace:** llama a una API externa configurada por el cliente
- **Cuándo se usa:** integración con Odoo, CRM, sistemas de reservas, etc.

#### `premium_ai_model`
- **Qué hace:** usa un modelo de IA superior (GPT-4o o Claude) para respuestas más complejas
- **Cuándo se usa:** activado por defecto para tenants Enterprise

---

## 6. Arquitectura técnica

### Servicios

Chatiro está compuesto por 4 servicios backend + 1 frontend:

| Servicio | Puerto | Responsabilidad |
|----------|--------|----------------|
| **Platform** | :3011 | Core multi-tenant: routing de WhatsApp, Chatwoot, AI client, provisioning, metering |
| **BFF-SaaS** | :3020 | API para el dashboard: auth, tenant CRUD, billing (Stripe), dashboard stats |
| **Bot Engine** | :3030 | Motor de bots: chat service genérico, tool executor, handoff |
| **Nucleus AI** | :3040 | Servicio de IA: chat completion (OpenRouter), RAG (ChromaDB), audio transcription |
| **Dashboard** | :4200 | Frontend Angular: registro, onboarding, config del bot, billing |

### Servicios de terceros (self-hosted)

| Servicio | Función |
|----------|---------|
| **Evolution API** | Conexión a WhatsApp (protocolo Baileys) |
| **Chatwoot** | Panel de agentes para plan Professional |
| **Redis** | Cache y queues para Chatwoot |
| **PostgreSQL** | DB local de Chatwoot (la DB principal está en Supabase) |
| **Nginx** | Reverse proxy, SSL termination |

### Comunicación entre servicios

```
Dashboard (Angular)
    │ HTTP
    ▼
BFF-SaaS (:3020)
    │ HTTP (internal)
    ▼
Platform (:3011) ◄──── Evolution API (webhooks)
    │                        ▲
    │ HTTP (internal)        │ HTTP (send messages)
    ▼                        │
Bot Engine (:3030) ──────────┘
    │
    │ HTTP (internal)
    ▼
Nucleus AI (:3040)
    │
    │ HTTP (external)
    ▼
OpenRouter API (GPT-4o-mini)
```

### Multi-tenancy

A diferencia de Euromoto (que tiene un BFF por marca), Chatiro usa un **único Bot Engine
genérico** que carga la configuración de cada tenant dinámicamente desde la base de datos:

- **System prompt:** generado a partir de los datos del negocio (nombre, sector, horarios, FAQ)
- **Tools:** cargadas según el plan del tenant
- **Chatwoot config:** account ID, API token, inbox ID (solo Professional+)
- **WhatsApp config:** instance ID de Evolution API
- **Límites:** mensajes/mes según plan

La config se cachea en memoria con TTL de 5 minutos para evitar queries a DB en cada mensaje.

---

## 7. Flujo del usuario

### Registro y onboarding

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│  1. REGISTRO                                            │
│     └─ Email + password (o Google) vía Supabase Auth    │
│                                                         │
│  2. SELECCIÓN DE PLAN                                   │
│     └─ Pricing page → Starter (29€) o Professional (79€)│
│     └─ Redirect a Stripe Checkout                       │
│                                                         │
│  3. PAGO CONFIRMADO                                     │
│     └─ Stripe webhook → Provisioning automático         │
│        ├─ Crear tenant en DB                            │
│        ├─ Crear instancia Evolution API                 │
│        ├─ Crear tools por defecto                       │
│        ├─ [Professional] Crear cuenta Chatwoot          │
│        └─ Crear colección ChromaDB                      │
│                                                         │
│  4. ONBOARDING WIZARD                                   │
│     ├─ Step 1: Datos del negocio (nombre, sector, desc) │
│     ├─ Step 2: Conectar WhatsApp (escanear QR)          │
│     ├─ Step 3: Info para el bot (FAQ, horarios)         │
│     └─ Step 4: Probar el bot (enviar mensaje de test)   │
│                                                         │
│  5. DASHBOARD                                           │
│     └─ Bot activo, estadísticas, configuración          │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Uso diario

El cliente no necesita entrar al dashboard a diario. El bot funciona solo. El dueño:

- Recibe **emails** cuando hay nuevos leads o solicitudes de cita
- Responde desde **WhatsApp Web** si el bot necesita ayuda (Starter)
- Usa el **panel Chatwoot** para gestionar conversaciones (Professional)
- Entra al **dashboard** para ver estadísticas, cambiar config o subir documentos

---

## 8. Flujo de un mensaje

### Mensaje entrante (cliente → bot)

```
1. Cliente envía "Hola, ¿a qué hora abrís mañana?" al +34 XXX (número del negocio)

2. Evolution API recibe el mensaje vía protocolo Baileys
   → Envía webhook MESSAGES_UPSERT a Platform

3. Platform recibe POST /api/v1/whatsapp/webhook/{tenant-slug}
   → Identifica tenant por slug
   → Carga config del tenant (caché)
   → Valida mensaje (deduplicación, no es de grupo, no es fromMe)
   → Persiste en DB (WhatsAppMessageLog)
   → Forward a Bot Engine con header x-tenant-id

4. Bot Engine recibe POST /api/v1/chat/whatsapp/webhook
   → Carga system prompt del tenant (caché)
   → Carga tools habilitadas (caché)
   → Carga contexto de la conversación (últimos N mensajes)
   → Llama a Nucleus AI: POST /api/v1/ai/chat/completion
     {
       model: "openai/gpt-4o-mini",
       messages: [system_prompt, ...context, user_message],
       tools: [get_business_hours, get_business_info, ...]
     }

5. Nucleus AI procesa vía OpenRouter
   → Respuesta: tool_call "get_business_hours" { day: "mañana" }

6. Bot Engine ejecuta la tool
   → Lee horarios del tenant desde DB
   → Resultado: "Mañana (martes) abrimos de 9:00 a 20:00"

7. Bot Engine llama a Nucleus AI de nuevo con el resultado de la tool
   → Respuesta final: "¡Hola! Mañana martes abrimos de 9:00 a 20:00. ¿Puedo ayudarte en algo más?"

8. Bot Engine envía respuesta a Platform
   → Platform envía a Evolution API: POST /message/sendText/{instance}
   → Evolution API envía el WhatsApp al cliente

9. [Professional] Platform sincroniza con Chatwoot
   → Crea/actualiza contacto y conversación
   → Añade mensajes (del cliente y del bot)
```

### Handoff a humano (Starter)

```
1. Bot no puede resolver → "Voy a notificar al responsable para que te atienda"
2. Bot envía WhatsApp al dueño: "Tienes un cliente que necesita atención: +34 XXX"
3. Marca conversación como "pendiente de humano"
4. Dueño abre WhatsApp Web y responde al cliente
5. Bot detecta mensaje fromMe: true → se silencia
6. Dueño atiende al cliente directamente
7. Tras 10 minutos sin actividad → bot retoma control
```

### Handoff a humano (Professional)

```
1. Bot ejecuta tool transfer_to_agent → "Te paso con un agente, un momento"
2. Crea/asigna conversación en Chatwoot
3. handedOffToAgent = true → bot se silencia
4. Agente ve la conversación en Chatwoot con todo el contexto
5. Agente responde en Chatwoot → mensaje se envía por WhatsApp
6. Agente resuelve la conversación en Chatwoot
7. handedOffToAgent = false → bot retoma control
8. Timeout: si agente no responde en 10min → bot retoma automáticamente
```

---

## 9. Infraestructura

### Filosofía

Chatiro está diseñado para ser operado por una sola persona con el mínimo coste posible.
Prioriza simplicidad sobre alta disponibilidad. Un solo VPS con Docker Compose.

### Servicios gestionados (no en nuestro servidor)

| Servicio | Proveedor | Coste | Función |
|----------|-----------|-------|---------|
| Base de datos | Supabase | 0-25$/mes | PostgreSQL + Auth |
| Secrets | Infisical Cloud | 0$ | Gestión de variables de entorno |
| Payments | Stripe | % por tx | Suscripciones y facturación |
| DNS + CDN | Cloudflare | 0$ | DNS, proxy, SSL, DDoS |
| Frontend | Cloudflare Pages | 0$ | Hosting de Angular compilado |
| Email | Resend o Brevo | 0$ | Email transaccional (free tier) |

### Servidor propio

| Componente | Proveedor | Specs | Coste |
|------------|-----------|-------|-------|
| VPS | Hetzner CX32 | 4 vCPU, 8GB RAM, 160GB SSD | 8€/mes |

Distribución de RAM:

```
nginx (reverse proxy)    128MB
chatiro-platform         384MB
chatiro-bot-engine       384MB
chatiro-bff-saas         256MB
evolution-api            256MB + 80MB/tenant
chatwoot (rails)        1.5GB
chatwoot-sidekiq         512MB
redis                    128MB
nucleus-ai               384MB
postgres (chatwoot)      256MB
─────────────────────────────
Base: ~4.2GB
Libre: ~3.8GB → ~30-40 tenants
```

### Coste total mensual

| Concepto | Coste |
|----------|-------|
| Hetzner VPS | 8€ |
| Supabase (free) | 0€ |
| Infisical (free) | 0€ |
| Cloudflare (free) | 0€ |
| Dominio | ~1€ |
| **Total** | **~9€/mes** |

Con 1 cliente Starter (29€/mes) ya se cubre la infra. Con 4 clientes hay margen.

### Escalabilidad

| Trigger | Acción | Coste |
|---------|--------|-------|
| 30+ tenants | Upgrade a Hetzner CX42 (16GB) | 15€/mes |
| 50+ tenants | Split en 2 VPS | ~20€/mes |
| 100+ tenants | Kubernetes / Hetzner Cloud | ~40-60€/mes |

---

## 10. Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | Angular 19, PrimeNG 19, Signals, Standalone components |
| Backend (3 servicios) | NestJS 11, TypeScript |
| ORM | Prisma 6 |
| Base de datos | PostgreSQL (Supabase) |
| Auth | Supabase Auth (JWT) |
| Pagos | Stripe (Checkout + Webhooks + Tax) |
| WhatsApp | Evolution API (Baileys) → futuro: Meta Cloud API |
| Panel agentes | Chatwoot (self-hosted) |
| IA | Nucleus AI Service → OpenRouter → GPT-4o-mini |
| RAG | ChromaDB (vectores por tenant) |
| Secrets | Infisical Cloud |
| Hosting backend | Hetzner VPS + Docker Compose |
| Hosting frontend | Cloudflare Pages |
| DNS + CDN | Cloudflare |
| Reverse proxy | Nginx |
| Monorepo | pnpm workspaces |
| Linter/Formatter | Biome |
| Email | Resend o Brevo |

---

## 11. Modelo de datos

### Entidades principales

```
Tenant (negocio/cliente)
├── TenantTool[] (tools habilitadas)
├── TenantApiKey[] (API keys, futuro)
├── WhatsAppConversation[] (conversaciones activas)
│   └── WhatsAppMessageLog[] (mensajes)
└── UsageRecord[] (uso mensual)
```

### Tenant

Entidad central. Representa un negocio que paga por Chatiro.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | UUID | Identificador único |
| name | String | Nombre del negocio |
| slug | String (unique) | URL-friendly, usado para routing de webhooks |
| ownerId | String | ID de Supabase Auth |
| plan | Enum | FREE_TRIAL, STARTER, PROFESSIONAL, ENTERPRISE |
| status | Enum | PROVISIONING, ACTIVE, SUSPENDED, CANCELLED |
| botName | String | Nombre del bot ("Asistente") |
| systemPrompt | Text | Prompt personalizado (Professional+) |
| language | String | Idioma del bot ("es") |
| welcomeMessage | String | Mensaje de bienvenida |
| whatsappProvider | Enum | EVOLUTION o META_CLOUD |
| whatsappPhoneNumber | String | Número conectado |
| whatsappInstanceId | String | Nombre de instancia en Evolution |
| chatwootAccountId | Int | ID de cuenta Chatwoot (Professional+) |
| messagesPerMonth | Int | Límite según plan |
| messagesUsed | Int | Contador del mes actual |
| features | JSON | Features habilitadas |

### Flujo de estados del Tenant

```
PROVISIONING → ACTIVE → SUSPENDED → ACTIVE (si paga)
                  │                     │
                  └─── CANCELLED ◄──────┘
```

---

## 12. Integraciones externas

### Evolution API
- **Función:** enviar y recibir mensajes de WhatsApp
- **Protocolo:** HTTP REST (no oficial, basado en Baileys/WhatsApp Web)
- **Endpoints principales:**
  - `POST /instance/create` — crear instancia
  - `GET /instance/connect/{name}` — obtener QR
  - `GET /instance/connectionState/{name}` — estado de conexión
  - `POST /message/sendText/{instance}` — enviar mensaje
- **Webhooks:** MESSAGES_UPSERT, CONNECTION_UPDATE

### Nucleus AI Service
- **Función:** chat completion con IA, RAG, transcripción de audio
- **Backend:** OpenRouter → GPT-4o-mini (default)
- **Endpoints principales:**
  - `POST /api/v1/ai/chat/completion` — chat con tools
  - `POST /api/v1/ai/transcribe` — audio → texto
- **RAG:** ChromaDB con colección por tenant

### Chatwoot (Professional+)
- **Función:** panel de agentes para atención al cliente
- **Platform API:** crear cuentas y inboxes programáticamente
- **Webhooks:** message_created, conversation_updated
- **Integración:** bidireccional (WhatsApp ↔ Chatwoot)

### Stripe
- **Función:** pagos y suscripciones
- **Flujo:** Checkout Session → Webhooks → Provisioning
- **Eventos:** checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.deleted

### Supabase
- **Función:** base de datos PostgreSQL + autenticación
- **Auth:** email/password + Google OAuth
- **DB:** acceso via Prisma ORM

---

## 13. Seguridad y cumplimiento

### RGPD (España/UE)
- Consentimiento explícito para tratamiento de datos
- Política de privacidad accesible
- Derecho de supresión (poder borrar datos de un contacto)
- DPA con Meta cuando se migre a Cloud API (Fase 2)

### Seguridad técnica
- HTTPS en todos los endpoints (Let's Encrypt + Cloudflare)
- JWT para autenticación (Supabase)
- Rate limiting en APIs públicas
- Input validation en todas las entradas
- CORS configurado por servicio
- Secrets gestionados en Infisical (nunca en código)
- Deduplicación de mensajes (evita procesamiento duplicado)

### Facturación
- Stripe Tax para IVA automático (21% España)
- Facturas conformes a normativa española

---

## 14. Estructura del repositorio

```
chatiro/
├── docs/
│   ├── PROJECT.md               # Este documento
│   ├── ARCHITECTURE.md          # Arquitectura técnica detallada
│   └── BACKLOG.md               # Backlog de desarrollo por fases
├── scripts/
│   └── create-clickup-tasks.py  # Script para crear tareas en ClickUp
├── docker/
│   ├── docker-compose.yml       # Producción
│   ├── docker-compose.dev.yml   # Desarrollo local
│   ├── nginx/
│   │   └── nginx.conf           # Reverse proxy
│   └── .env.example             # Variables de entorno
├── backend/
│   ├── platform/                # Core multi-tenant (:3011)
│   │   ├── src/
│   │   │   └── modules/
│   │   │       ├── whatsapp/    # Webhooks, Evolution API client
│   │   │       ├── chatwoot/    # Chatwoot multi-tenant
│   │   │       ├── ai/          # AI service client
│   │   │       ├── provisioning/# Auto-provisioning de tenants
│   │   │       └── metering/    # Conteo de mensajes
│   │   ├── prisma/
│   │   │   └── schema.prisma    # Schema de base de datos
│   │   └── Dockerfile
│   ├── bff-saas/                # API del dashboard (:3020)
│   │   ├── src/
│   │   │   └── modules/
│   │   │       ├── auth/        # Supabase JWT guard
│   │   │       ├── tenant/      # CRUD de tenant
│   │   │       ├── billing/     # Stripe checkout + webhooks
│   │   │       └── dashboard/   # Stats y config
│   │   └── Dockerfile
│   └── bot-engine/              # Motor de bots (:3030)
│       ├── src/
│       │   └── modules/
│       │       ├── chat/        # Chat service genérico
│       │       ├── tools/       # Tool executor + tools
│       │       └── flows/       # Flow engine (futuro)
│       └── Dockerfile
├── frontend/
│   └── dashboard/               # Angular 19 app
│       └── src/app/
│           └── pages/
│               ├── auth/        # Login, register
│               ├── onboarding/  # Wizard paso a paso
│               ├── dashboard/   # Home con KPIs
│               ├── bot-config/  # Config del bot
│               └── billing/     # Plan y suscripción
├── libs/
│   ├── dtos/                    # DTOs compartidos (Zod)
│   └── utils/                   # Utilidades compartidas
├── package.json
├── pnpm-workspace.yaml
└── biome.json
```

---

## 15. Desarrollo local

### Requisitos previos
- Node.js 20+
- pnpm 8.15+
- Docker + Docker Compose
- Cuenta Supabase (proyecto creado)

### Setup

```bash
# 1. Clonar repo
git clone <repo-url> chatiro && cd chatiro

# 2. Instalar dependencias
pnpm install

# 3. Copiar variables de entorno
cp docker/.env.example .env

# 4. Levantar servicios externos (Evolution, Chatwoot, Redis, Postgres)
docker compose -f docker/docker-compose.dev.yml up -d

# 5. Ejecutar migraciones
cd backend/platform && npx prisma migrate dev && cd ../..

# 6. Arrancar todos los servicios en modo desarrollo
pnpm dev
```

### Puertos en desarrollo

| Servicio | Puerto |
|----------|--------|
| Platform | http://localhost:3011 |
| BFF-SaaS | http://localhost:3020 |
| Bot Engine | http://localhost:3030 |
| Nucleus AI | http://localhost:3040 |
| Dashboard | http://localhost:4200 |
| Evolution API | http://localhost:8080 |
| Chatwoot | http://localhost:3000 |

---

## 16. Despliegue

### Producción (Hetzner VPS)

```bash
# 1. SSH al servidor
ssh root@<ip-servidor>

# 2. Clonar repo
git clone <repo-url> chatiro && cd chatiro

# 3. Configurar .env con secrets de producción
cp docker/.env.example .env
nano .env  # rellenar con valores de Infisical

# 4. Build y deploy
docker compose -f docker/docker-compose.yml up -d --build

# 5. Ejecutar migraciones
docker compose exec platform npx prisma migrate deploy

# 6. Verificar
docker compose ps
curl https://api.chatiro.com/health
```

### DNS (Cloudflare)

| Registro | Tipo | Valor |
|----------|------|-------|
| api.chatiro.com | A | IP del VPS |
| chatwoot.chatiro.com | A | IP del VPS |
| app.chatiro.com | CNAME | chatiro.pages.dev |

### Frontend (Cloudflare Pages)

El frontend Angular se despliega automáticamente en Cloudflare Pages.
Build command: `cd frontend/dashboard && ng build`
Output directory: `frontend/dashboard/dist/dashboard/browser`

---

## 17. Roadmap

### MVP (actual) — ~8 semanas

Todo lo descrito en este documento. Plan Starter + Professional funcionando.

### Post-MVP

| Feature | Fase | Descripción |
|---------|------|-------------|
| Meta Cloud API | 2 | WhatsApp oficial vía Embedded Signup |
| Custom tools | 2 | Tools configurables por tenant (webhooks) |
| Analytics | 2 | Métricas detalladas de conversaciones |
| Plan Enterprise | 2 | GPT-4o/Claude, web search, API pública |
| Bot web | 3 | Widget embeddable para sitios web |
| Landing page | 3 | Marketing y SEO |
| White-label | 3 | Para agencias |
| Multi-idioma | 3 | Expansión fuera de España |
| Marketplace | 3 | Integraciones plug-and-play |

---

## 18. Documentos relacionados

| Documento | Contenido |
|-----------|-----------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Arquitectura técnica detallada, diagramas, schema Prisma, código de ejemplo |
| [BACKLOG.md](./BACKLOG.md) | Backlog completo con 13 fases, 200 tareas, estimaciones y dependencias |

---

## 19. Glosario

| Término | Definición |
|---------|-----------|
| **Tenant** | Un negocio/cliente que paga por Chatiro |
| **Tool** | Función que la IA puede invocar (get_business_info, collect_lead, etc.) |
| **RAG** | Retrieval Augmented Generation — buscar info relevante antes de generar respuesta |
| **Handoff** | Transferir una conversación del bot a un agente humano |
| **Evolution API** | Servicio open-source para conectar a WhatsApp vía protocolo Baileys |
| **Chatwoot** | Panel open-source de atención al cliente (usado en plan Professional) |
| **ChromaDB** | Base de datos vectorial para RAG |
| **Provisioning** | Proceso automático de crear todos los recursos de un tenant nuevo |
| **BFF** | Backend For Frontend — API específica para el frontend |
| **Metering** | Conteo de uso (mensajes/mes) para enforcement de límites |
| **BSP** | Business Solution Provider — intermediario oficial de la API de Meta |
| **Nucleus AI** | Servicio de IA propio (clonado de proyecto Euromoto) |
| **OpenRouter** | Gateway de APIs de IA que permite usar múltiples modelos (GPT, Claude, etc.) |
