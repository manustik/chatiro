<div align="center">
  <h1>Chatiro</h1>
  <p><strong>Open-source WhatsApp AI chatbot SaaS for small businesses.</strong></p>
  <p>Connect a WhatsApp number, upload your business knowledge and let an AI assistant answer customers 24/7.</p>
  <p>
    <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-Apache--2.0-blue?style=for-the-badge" /></a>
    <a href="https://github.com/manustik/chatiro/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/manustik/chatiro/ci.yml?branch=main&style=for-the-badge" /></a>
    <a href="https://github.com/manustik/chatiro/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/manustik/chatiro?style=for-the-badge" /></a>
  </p>
  <p>
    <img alt="NestJS" src="https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white" />
    <img alt="Angular" src="https://img.shields.io/badge/Angular-21-DD0031?logo=angular&logoColor=white" />
    <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?logo=supabase&logoColor=white" />
    <img alt="WhatsApp" src="https://img.shields.io/badge/WhatsApp-Cloud%20API-25D366?logo=whatsapp&logoColor=white" />
    <img alt="Stripe" src="https://img.shields.io/badge/Stripe-Billing-635BFF?logo=stripe&logoColor=white" />
  </p>
</div>

> **Demo:** no hosted demo yet. Run it locally with the quick start below.

Plataforma SaaS de chatbots con IA para WhatsApp. Permite a negocios crear y gestionar asistentes virtuales que responden automaticamente a sus clientes por WhatsApp.

## Propuesta de valor

Un negocio se registra, configura su bot (nombre, descripcion, sector), sube documentos a su base de conocimiento y conecta su WhatsApp. A partir de ese momento, el bot responde automaticamente a los clientes usando IA + RAG (Retrieval-Augmented Generation).

---

## Planes y precios

| | Free | Starter | Professional | Enterprise |
|---|---|---|---|---|
| **Precio** | $0/mes | $X/mes | $X/mes | Personalizado |
| **Chatbots** | 1 | 3 | 10 | 50 |
| **Mensajes/mes** | 100 | 1,000 | 5,000 | 25,000 |
| **Base de conocimiento** | Si | Si | Si | Si |
| **Documentos por bot** | 3 | 10 | 50 | Ilimitados |
| **Inbox (conversaciones)** | No | No | Si | Si |
| **Campanas masivas** | No | No | Si | Si |
| **Automatizaciones** | No | No | No | Si |
| **Analytics** | Basico | Basico | Avanzado | Avanzado |
| **Soporte** | Comunidad | Email | Prioritario | Dedicado |
| **Bot extra** | - | $X/mes | $X/mes | Incluido |

> **Pool de mensajes compartido**: el limite de mensajes es por cuenta, no por bot. Si tienes 3 bots con plan Starter (1000 msgs), los 1000 se reparten entre los 3.

### Que cuenta como "mensaje"

- Cada respuesta del bot = 1 mensaje
- Los mensajes entrantes del cliente NO cuentan
- Las busquedas de prueba en la base de conocimiento NO cuentan (rate limit: 10/min)

---

## Funcionalidades implementadas

### Core
- [x] Registro/login con Supabase Auth
- [x] Onboarding (crear negocio con nombre + slug)
- [x] Multi-bot por cuenta (crear multiples chatbots)
- [x] Bot Switcher (selector de bot con creacion inline)
- [x] Limites por plan (max bots, pool mensajes compartido)

### Configuracion del bot
- [x] Nombre, mensaje de bienvenida, descripcion del negocio, sector
- [x] System prompt personalizable
- [x] Horarios de atencion (JSON)

### Base de conocimiento (RAG)
- [x] Upload de documentos (PDF, TXT, MD) — max 10MB
- [x] Extraccion de texto + chunking (1500 chars, 200 overlap)
- [x] Embeddings con OpenAI `text-embedding-3-small` (1536 dims)
- [x] Busqueda semantica con pgvector (cosine similarity)
- [x] Test search desde el dashboard (rate limited, sin consumo de mensajes)
- [x] El bot usa RAG automaticamente via tool `get_business_info`
- [x] Limite de documentos por plan (Free: 3, Starter: 10, Pro: 50, Enterprise: ilimitado)

### WhatsApp
- [x] Conexion via Embedded Signup (Meta Cloud API oficial)
- [x] Recepcion de mensajes (webhook Meta)
- [x] Respuesta automatica con IA (Sentinel AI → OpenRouter)
- [x] Desconexion y reconexion

### Tools del bot (via Sentinel AI)
- [x] `get_business_info` — busca en knowledge base + FAQ
- [x] `get_business_hours` — horarios de atencion
- [x] `collect_lead` — captura datos del cliente (nombre, email, telefono)
- [x] `book_appointment` — solicita cita
- [x] `send_notification` — notificacion al dueño

### Dashboard
- [x] Vista general con stats de cuenta (mensajes, bots, plan)
- [x] Cards por bot (estado WhatsApp, mensajes, documentos)
- [x] Links directos a configurar/conectar cada bot

### Ajustes
- [x] Perfil del negocio (nombre, slug, idioma)
- [x] Selector de idioma del bot (es, en, fr, pt, de, it)
- [x] Plan y uso (barra de progreso, mensajes restantes)
- [x] Eliminar cuenta (con confirmacion de slug + cascade delete)
- [x] Cerrar sesion

### Robustez
- [x] Global exception filter (ZodError→400, Prisma P2002→409/P2025→404, HttpException nativo, catch-all 500)
- [x] Pagina 404 (not-found) para rutas inexistentes
- [x] Click en contacto navega a conversaciones filtradas por telefono

### Inbox / Conversaciones
- [x] Lista de conversaciones con busqueda y filtros (abiertas/cerradas)
- [x] Chat con burbujas (incoming/outgoing), badge AI en respuestas del bot
- [x] Enviar mensajes manualmente desde el dashboard (handoff humano)
- [x] Toggle bot activo/pausado por conversacion
- [x] Cerrar/reabrir conversaciones
- [x] Scroll infinito hacia arriba para historial
- [x] Polling cada 5s para mensajes nuevos (indicador visual)
- [x] Responsive mobile (sidebar + chat toggle)

### Metering y limites
- [x] Pool de mensajes compartido entre bots (messagesUsed/messagesPerMonth)
- [x] Bloqueo automatico en Platform cuando se alcanza el limite
- [x] Banner de advertencia en dashboard al 80% y 100% del limite
- [x] Error handling en inbox cuando WhatsApp no conectado
- [x] Reset mensual automatico del contador (cron el 1ro de cada mes, archiva en UsageRecord)

### Onboarding — Sector templates
- [x] 8 sectores predefinidos (peluqueria, clinica, restaurante, gimnasio, hotel, tienda, inmobiliaria, educacion)
- [x] Cada template incluye: system prompt, FAQ, horarios de atencion
- [x] Seleccion de sector al crear bot (quick setup)

### Email transaccional (Resend)
- [x] Notificacion de nuevo lead capturado
- [x] Confirmacion de cita solicitada
- [x] Alertas al propietario del negocio

### Seeds
- [x] `pnpm seed` — menu interactivo con 4 presets
- [x] `pnpm seed:fresh` — 4 cuentas Supabase sin tenants (para onboarding)
- [x] `pnpm seed:all-plans` — 4 tenants con conversaciones y mensajes de ejemplo
- [x] Reset completo de Supabase Auth (borra TODOS los usuarios)

---

## Funcionalidades pendientes

### Contactos / CRM
- [x] Leads capturados por el bot (filtros por estado, cambio de estado)
- [x] Citas solicitadas por el bot (filtros por estado, cambio de estado)
- [x] Lista unificada de contactos (desde conversaciones WhatsApp)
- [x] Busqueda por nombre/telefono, badges de leads/citas por contacto
- [ ] Historial de interacciones por contacto

### Campanas MVP (Professional+)
- [x] CRUD de campanas (crear borrador, listar, detalle, eliminar)
- [x] Envio masivo a todos los contactos del bot
- [x] Tracking por mensaje (sent/failed con error)
- [x] Polling de estado (DRAFT→SENDING→SENT/FAILED)
- [x] Gate de plan (Professional+ requerido)
- [ ] Plantillas personalizables — *Proximamente (plan gate)*
- [ ] Segmentacion de contactos — *Proximamente*
- [ ] Programacion de envios — *Proximamente*

### Automatizaciones MVP (Enterprise) ✓ Implementada
- [x] Triggers: nuevo lead, nueva cita, palabra clave
- [x] Acciones: enviar WhatsApp, notificar propietario
- [x] Templates con variables ({{name}}, {{phone}}, etc.)
- [x] Toggle enable/disable, contador de ejecuciones
- [x] Gate de plan Enterprise
- [ ] Editor visual de flujos
- [ ] Cadenas de automatizaciones (multi-step)

### Analytics (solo planes de pago)
- [x] Metricas: total mensajes, entrantes, salientes, respuestas IA, contactos unicos
- [x] Grafica de mensajes por dia (barras CSS, periodos 7/30/90 dias)
- [x] Top herramientas usadas y top intenciones detectadas (bot-engine ahora popula toolUsed e intent)
- [x] Gate de plan gratuito (muestra mensaje de upgrade)
- [x] Tasa de resolucion del bot vs handoff humano
- [x] Tiempo medio de respuesta (promedio incoming→outgoing)

### Billing (Stripe)
- [x] Modulo billing con Stripe (checkout, portal, webhooks)
- [x] UI de upgrade de plan en settings (3 cards: Starter/Professional/Enterprise)
- [x] Gestion de suscripcion via Stripe Customer Portal
- [x] Webhook handler: checkout.session.completed, subscription.updated/deleted, invoice.payment_failed
- [x] Graceful degradation: si `STRIPE_SECRET_KEY` no esta, endpoints devuelven `{ configured: false }`
- [ ] Bot extra como add-on

---

## Arquitectura

```
                    ┌─────────────┐
                    │  Frontend   │
                    │  (Angular)  │
                    │  :4200      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │  BFF SaaS   │
                    │  (NestJS)   │
                    │  :3020      │
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
       ┌──────▼──────┐ ┌──▼────┐ ┌─────▼──────┐
       │  Platform    │ │  Bot  │ │  Sentinel  │
       │  (NestJS)    │ │Engine │ │  AI        │
       │  :3010       │ │:3030  │ │  :5002     │
       └──────┬───────┘ └──────┘ └────────────┘
              │
       ┌──────▼──────┐
       │  Meta Graph  │
       │  API (Cloud) │
       │  (externo)   │
       └──────────────┘
              │
       ┌──────▼──────┐
       │  Supabase   │
       │  PostgreSQL  │
       │  + pgvector  │
       └─────────────┘
```

### Servicios

| Servicio | Puerto | Responsabilidad |
|----------|--------|-----------------|
| **Frontend** | 4200 | Dashboard Angular (standalone components, signals) |
| **BFF SaaS** | 3020 | Gateway autenticado, proxy a Platform, validacion de ownership |
| **Platform** | 3010 | Logica core: WhatsApp (Meta Cloud API), Knowledge Base, CRUD tenants |
| **Bot Engine** | 3030 | Procesa mensajes entrantes, llama a Sentinel AI, ejecuta tools |
| **Sentinel AI** | 5002 | Proxy a OpenRouter/OpenAI, chat completion con tools |
| **Supabase** | - | Auth + PostgreSQL + pgvector |

> **WhatsApp**: Se conecta directamente via Meta Cloud API (Graph API v21.0). No requiere servicio self-hosted.

---

## Tenant lifecycle

Los tenants se crean con status `ACTIVE` desde el onboarding (BFF SaaS). Cuando WhatsApp se conecta (`connection.update` → `state: open`), Platform refuerza `status: ACTIVE` como safety net.

El webhook de WhatsApp solo procesa mensajes de tenants con `status === 'ACTIVE'`.

## Usage metering

- `messagesUsed` se incrementa en Platform por cada mensaje procesado
- Un cron job (`MeteringService`) se ejecuta el 1ro de cada mes a medianoche:
  1. Archiva el uso del mes anterior en `UsageRecord` (upsert por tenantId + month)
  2. Resetea `messagesUsed = 0` para todos los tenants con uso
- `UsageRecord` guarda el historial mensual para facturacion y analytics

---

## Stack tecnico

- **Frontend**: Angular 19, standalone components, signals, Lucide icons, Angular Material (snackbar)
- **Backend**: NestJS (monorepo pnpm workspaces)
- **DB**: Supabase PostgreSQL + pgvector
- **AI**: OpenRouter (via Sentinel) + OpenAI Embeddings (`text-embedding-3-small`)
- **WhatsApp**: Meta Cloud API oficial (Graph API v21.0)
- **Auth**: Supabase Auth (email/password)
- **Libs compartidas**: `@chatiro/dtos`, `@chatiro/utils`

---

## Cuentas de prueba (seed)

Generadas con `pnpm seed:all-plans`. Cada cuenta tiene un negocio con un plan diferente.

| Plan | Email | Negocio |
|------|-------|---------|
| FREE_TRIAL | free@chatiro.dev | Peluqueria Luna |
| STARTER | starter@chatiro.dev | Clinica Dental Sonrie |
| PROFESSIONAL | pro@chatiro.dev | Gimnasio PowerFit |
| ENTERPRISE | enterprise@chatiro.dev | Hotel Costa Azul |

La contraseña de estas cuentas se toma de `SEED_PASSWORD` en `.env`. No hay contraseña por defecto y nunca debe usarse en producción.

> **Nota**: Ejecutar cualquier seed borra TODOS los datos (BD + usuarios Supabase Auth, incluidas cuentas Google).
>
> Presets disponibles: `pnpm seed` (menu interactivo), `pnpm seed:fresh` (solo cuentas, para onboarding), `pnpm seed:all-plans` (cuentas + tenants + conversaciones).
>
> **WhatsApp**: La conexion requiere configurar una Meta Business Account y completar el Embedded Signup desde el dashboard.

---

## Variables de entorno

Archivo unico en la raiz del proyecto: `/.env` (ver `.env.example`).

Todos los servicios leen del mismo `.env` root:
- NestJS: via `ConfigModule.forRoot({ envFilePath: '../../.env' })`
- Prisma: via `dotenv -e ../../.env` en los scripts npm
- Seeds: via `dotenv.config({ path: '../../../../.env' })`

### Variables principales

```
# Supabase
SUPABASE_URL=https://...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...  # solo para seeds/admin

# Database
DATABASE_URL=postgresql://...  # pgbouncer (port 6543)
DIRECT_URL=postgresql://...    # directo (port 5432, migraciones)

# AI
OPENAI_API_KEY=...             # embeddings (platform)
OPENROUTER_API_KEY=...         # chat completion (sentinel)
AI_MODEL=...                   # modelo del bot-engine

# WhatsApp (Meta Cloud API)
META_APP_ID=...
META_APP_SECRET=...
META_SYSTEM_TOKEN=...
META_WEBHOOK_VERIFY_TOKEN=...

# Email (Resend)
RESEND_API_KEY=re_...

# Monitoring
SENTRY_DSN=https://...

# Services
PLATFORM_URL=http://localhost:3011
BOT_ENGINE_URL=http://localhost:3030
BFF_SAAS_URL=http://localhost:3020
SENTINEL_AI_URL=http://localhost:5002

# Stripe (opcional — billing deshabilitado si no se configuran)
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_STARTER=price_...
STRIPE_PRICE_PROFESSIONAL=price_...
STRIPE_PRICE_ENTERPRISE=price_...
FRONTEND_URL=http://localhost:4200
```

> La dashboard Angular lee `supabaseUrl` y `supabaseAnonKey` de `frontend/dashboard/src/environments/environment*.ts`. Configura tu proyecto ahí (o en el build de tu despliegue) y no commitees claves reales.

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md) y [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Las contribuciones entran por Pull Request con lint, tests y build en verde.

## Seguridad

No abras un issue público para vulnerabilidades. Usa la pestaña **Security** del repo o consulta [SECURITY.md](SECURITY.md).

## Licencia

Apache-2.0. Consulta [LICENSE](LICENSE) y [NOTICE](NOTICE).
