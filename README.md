# Chatiro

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

### WhatsApp
- [x] Conexion via QR (Evolution API)
- [x] Recepcion de mensajes (webhook)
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
- [x] Plan y uso (barra de progreso, mensajes restantes)
- [x] Cerrar sesion

---

## Funcionalidades pendientes

### Inbox / Conversaciones (Professional+)
- [ ] Ver conversaciones en tiempo real
- [ ] Responder manualmente (handoff humano)
- [ ] Asignar conversaciones a agentes
- [ ] Historial completo de mensajes

### Contactos / CRM
- [ ] Lista de contactos (desde WhatsApp)
- [ ] Leads capturados por el bot
- [ ] Calendario de citas
- [ ] Historial de interacciones por contacto

### Campanas (Professional+)
- [ ] Envio masivo de mensajes por WhatsApp
- [ ] Plantillas personalizables
- [ ] Segmentacion de contactos
- [ ] Programacion de envios
- [ ] Metricas de campanas

### Automatizaciones (Enterprise)
- [ ] Triggers: nuevo lead, cita, mensaje con keyword
- [ ] Acciones: enviar mensaje, notificar, etiquetar
- [ ] Editor visual de flujos
- [ ] Plantillas predefinidas

### Analytics
- [ ] Mensajes por dia/semana/mes (grafica)
- [ ] Tasa de resolucion del bot vs handoff humano
- [ ] Preguntas mas frecuentes
- [ ] Tiempo medio de respuesta

### Billing
- [ ] Integracion con Stripe
- [ ] Checkout para upgrade de plan
- [ ] Portal de facturacion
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
       └──────┬───────┘ └──┬───┘ └────────────┘
              │            │
       ┌──────▼──────┐     │
       │  Evolution  │     │
       │  API        │◄────┘
       │  :8080      │
       └─────────────┘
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
| **Platform** | 3010 | Logica core: WhatsApp, Knowledge Base, CRUD tenants |
| **Bot Engine** | 3030 | Procesa mensajes entrantes, llama a Sentinel AI, ejecuta tools |
| **Sentinel AI** | 5002 | Proxy a OpenRouter/OpenAI, chat completion con tools |
| **Evolution API** | 8080 | Conexion WhatsApp (QR, envio/recepcion mensajes) |
| **Supabase** | - | Auth + PostgreSQL + pgvector |

---

## Stack tecnico

- **Frontend**: Angular 19, standalone components, signals, Lucide icons, Angular Material (snackbar)
- **Backend**: NestJS (monorepo pnpm workspaces)
- **DB**: Supabase PostgreSQL + pgvector
- **AI**: OpenRouter (via Sentinel) + OpenAI Embeddings (`text-embedding-3-small`)
- **WhatsApp**: Evolution API v2.3.6 (self-hosted Docker)
- **Auth**: Supabase Auth (email/password)
- **Libs compartidas**: `@chatiro/dtos`, `@chatiro/utils`

---

## Variables de entorno

### Platform (.env)
```
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
EVOLUTION_API_URL=http://localhost:8080
EVOLUTION_API_KEY=...
OPENAI_API_KEY=...  # para embeddings
```

### BFF SaaS (.env)
```
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
PLATFORM_URL=http://localhost:3010/api/v1
SUPABASE_URL=https://...
SUPABASE_KEY=...
```

### Bot Engine (.env)
```
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
PLATFORM_URL=http://localhost:3010
SENTINEL_AI_URL=http://localhost:5002
AI_MODEL=google/gemma-3-4b-it:free
```
