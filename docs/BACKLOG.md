# Chatiro — Backlog de desarrollo

> Organizado por fases. Cada fase es un Epic en ClickUp.
> Prioridades: 🔴 Crítica | 🟠 Alta | 🟡 Media | 🟢 Baja
> Estimaciones en horas de desarrollo (1 persona).

---

## Fase 1 — Infraestructura y setup del proyecto

> **Epic**: Infraestructura base
> **Objetivo**: tener el monorepo, la infra y los servicios base corriendo
> **Estimación total**: 12-16h

### 1.1 Setup del monorepo

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 1.1.1 | Crear monorepo con pnpm workspaces | 🔴 | 1h | package.json raíz, pnpm-workspace.yaml, biome.json |
| 1.1.2 | Scaffold backend/platform (NestJS 11) | 🔴 | 1h | Clonar estructura de euromoto/platform, limpiar módulos específicos |
| 1.1.3 | Scaffold backend/bot-engine (NestJS 11) | 🔴 | 1h | Clonar estructura de euromoto/bff-talaria, limpiar lógica Talaria |
| 1.1.4 | Scaffold backend/bff-saas (NestJS 11) | 🔴 | 1h | Nuevo servicio, estructura base |
| 1.1.5 | Scaffold frontend/dashboard (Angular 19) | 🔴 | 1h | ng new con standalone, PrimeNG, configuración base |
| 1.1.6 | Crear libs/dtos y libs/utils | 🟠 | 0.5h | Clonar de euromoto, limpiar DTOs específicos |
| 1.1.7 | Configurar scripts de desarrollo (pnpm dev, build, etc.) | 🟠 | 0.5h | Concurrently para todos los servicios |

### 1.2 Infraestructura cloud

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 1.2.1 | Contratar Hetzner VPS CX32 (8GB) | 🔴 | 0.5h | Alemania o Finlandia |
| 1.2.2 | Setup inicial del VPS (SSH, firewall, Docker, Docker Compose) | 🔴 | 2h | ufw, fail2ban, docker, docker-compose |
| 1.2.3 | Crear proyecto Supabase (separado de Euromoto) | 🔴 | 0.5h | Nuevo proyecto, nueva DB |
| 1.2.4 | Configurar Cloudflare (DNS + dominio chatiro) | 🔴 | 1h | DNS, proxy, SSL, Page Rules |
| 1.2.5 | Configurar Infisical Cloud (proyecto Chatiro) | 🟠 | 0.5h | Proyecto separado de Euromoto |
| 1.2.6 | Registrar dominio chatiro.com/.io | 🔴 | 0.5h | Namecheap o Cloudflare Registrar |

### 1.3 Docker y deployment

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 1.3.1 | Crear Dockerfile para platform | 🔴 | 1h | Multi-stage build, node:20-alpine |
| 1.3.2 | Crear Dockerfile para bot-engine | 🔴 | 0.5h | Similar a platform |
| 1.3.3 | Crear Dockerfile para bff-saas | 🔴 | 0.5h | Similar a platform |
| 1.3.4 | Crear docker-compose.yml (producción) | 🔴 | 2h | Todos los servicios: platform, bot-engine, bff-saas, evolution, chatwoot, redis, postgres, nginx |
| 1.3.5 | Crear docker-compose.dev.yml (desarrollo local) | 🟠 | 1h | Override con volumes, hot-reload |
| 1.3.6 | Configurar nginx reverse proxy | 🔴 | 1h | Routing: api.chatiro.com → servicios, app.chatiro.com → frontend |
| 1.3.7 | Crear .env.example con todas las variables | 🟠 | 0.5h | Documentar cada variable |

---

## Fase 2 — Base de datos y auth

> **Epic**: Core backend
> **Objetivo**: schema de DB, auth funcionando, tenant CRUD
> **Estimación total**: 14-18h

### 2.1 Base de datos

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 2.1.1 | Crear schema Prisma completo (Tenant, TenantTool, TenantApiKey, WhatsAppConversation, WhatsAppMessageLog, UsageRecord) | 🔴 | 2h | Basado en la sección 7 de ARCHITECTURE.md |
| 2.1.2 | Generar y ejecutar migración inicial | 🔴 | 0.5h | npx prisma migrate dev |
| 2.1.3 | Crear seed con datos de prueba (tenant demo) | 🟡 | 1h | Tenant de test con config completa |
| 2.1.4 | Configurar Prisma Service en platform | 🔴 | 0.5h | Clonar de euromoto |

### 2.2 Autenticación

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 2.2.1 | Configurar Supabase Auth (email + Google) | 🔴 | 1h | Nuevo proyecto Supabase |
| 2.2.2 | Crear auth module en bff-saas (guard, decorators) | 🔴 | 2h | Supabase JWT validation |
| 2.2.3 | Crear middleware de tenant resolution (JWT → tenant) | 🔴 | 2h | Extraer tenantId del user, inyectar en request |
| 2.2.4 | Crear auth pages en frontend (login, register) | 🔴 | 3h | Supabase JS client, formularios PrimeNG |
| 2.2.5 | Implementar auth guard en Angular (canActivate) | 🔴 | 1h | Redirect a login si no autenticado |

### 2.3 Tenant management

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 2.3.1 | CRUD de tenant en bff-saas (create, read, update) | 🔴 | 2h | POST/GET/PATCH /api/v1/tenant |
| 2.3.2 | Endpoint de onboarding (crear tenant tras registro) | 🔴 | 1h | POST /api/v1/tenant/setup → crea tenant con datos básicos |
| 2.3.3 | Validación de slug único | 🟠 | 0.5h | Check antes de crear |
| 2.3.4 | Página de onboarding en frontend (nombre negocio, sector, datos básicos) | 🔴 | 2h | Wizard step-by-step |

---

## Fase 3 — Nucleus AI Service (clonar y desplegar)

> **Epic**: Servicio de IA
> **Objetivo**: tener el servicio de IA corriendo en nuestro servidor, independiente de Euromoto
> **Estimación total**: 6-8h

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 3.1 | Clonar repositorio de Nucleus AI Service | 🔴 | 0.5h | Copiar, no fork (repo separado) |
| 3.2 | Limpiar configuración específica de Euromoto | 🔴 | 1h | Quitar referencias a Talaria/Kayo, dejar genérico |
| 3.3 | Crear Dockerfile para Nucleus AI | 🔴 | 1h | Si no existe ya |
| 3.4 | Configurar OpenRouter API key propia (separada de Euromoto) | 🔴 | 0.5h | Nueva cuenta o nueva key |
| 3.5 | Integrar en docker-compose.yml | 🔴 | 0.5h | Añadir servicio nucleus-ai |
| 3.6 | Configurar ChromaDB para RAG por tenant | 🟠 | 2h | Colección por tenant para aislamiento de datos |
| 3.7 | Crear AI module en Platform (client HTTP hacia Nucleus) | 🔴 | 1h | Clonar de euromoto/platform/modules/ai, adaptar |
| 3.8 | Test E2E: enviar prompt → recibir respuesta | 🔴 | 1h | Verificar que funciona independiente |

---

## Fase 4 — WhatsApp (Evolution API)

> **Epic**: Conexión WhatsApp
> **Objetivo**: el cliente puede escanear QR y recibir/enviar mensajes
> **Estimación total**: 18-22h

### 4.1 Evolution API setup

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 4.1.1 | Integrar Evolution API en docker-compose.yml | 🔴 | 1h | Imagen oficial, config de persistencia |
| 4.1.2 | Configurar volumen persistente para sesiones | 🔴 | 0.5h | Para que sobreviva a reinicios |
| 4.1.3 | Crear EvolutionApiService en Platform (HTTP client) | 🔴 | 2h | Clonar de euromoto, adaptar a multi-tenant dinámico |
| 4.1.4 | Endpoint: crear instancia por tenant | 🔴 | 1h | POST /instance/create con webhook config |
| 4.1.5 | Endpoint: obtener QR de conexión | 🔴 | 1h | GET /instance/connect/{name} → base64 |
| 4.1.6 | Endpoint: estado de conexión | 🔴 | 1h | GET /instance/connectionState/{name} |

### 4.2 Conexión QR desde frontend

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 4.2.1 | API en bff-saas: POST /tenant/whatsapp/connect | 🔴 | 1h | Proxy a Platform |
| 4.2.2 | API en bff-saas: GET /tenant/whatsapp/status | 🔴 | 1h | Proxy a Platform |
| 4.2.3 | Componente ConnectWhatsapp en Angular | 🔴 | 3h | QR display, polling, refresh, estados |
| 4.2.4 | Integrar en flujo de onboarding | 🔴 | 1h | Paso 2 del wizard: "Conecta tu WhatsApp" |
| 4.2.5 | Manejar desconexión (webhook CONNECTION_UPDATE) | 🟠 | 2h | Notificar al cliente si se desconecta |

### 4.3 Webhook y routing de mensajes

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 4.3.1 | Webhook controller en Platform: POST /whatsapp/webhook/{tenant-slug} | 🔴 | 2h | Recibe MESSAGES_UPSERT de Evolution |
| 4.3.2 | Normalización de mensajes (Evolution format → DTO interno) | 🔴 | 1h | Clonar de euromoto, adaptar |
| 4.3.3 | Deduplicación de mensajes (por messageId) | 🔴 | 1h | WhatsAppStorageService adaptado |
| 4.3.4 | Routing: Platform → Bot Engine (con x-tenant-id header) | 🔴 | 1h | Forward async al Bot Engine |
| 4.3.5 | Envío de respuestas: Bot Engine → Platform → Evolution API | 🔴 | 1h | sendText/{instance} |

---

## Fase 5 — Bot Engine

> **Epic**: Motor de bots
> **Objetivo**: bot genérico que responde con IA y ejecuta tools por tenant
> **Estimación total**: 24-30h

### 5.1 Chat service genérico

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 5.1.1 | Crear ChatService genérico (carga config por tenant desde DB) | 🔴 | 3h | Clonar de bff-talaria/chat.service.ts, hacer genérico |
| 5.1.2 | Tenant config cache (cargar prompt + tools en memoria, TTL 5min) | 🔴 | 2h | Evitar query a DB en cada mensaje |
| 5.1.3 | System prompt dinámico por tenant | 🔴 | 2h | Template base + variables del tenant (nombre, horarios, info) |
| 5.1.4 | Conversation context management (in-memory + DB) | 🔴 | 2h | Clonar patrón de euromoto |
| 5.1.5 | Webhook controller en Bot Engine: POST /chat/whatsapp/webhook | 🔴 | 1h | Recibe mensajes de Platform |

### 5.2 Tool executor

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 5.2.1 | Crear ToolExecutorService (carga tools habilitadas del tenant) | 🔴 | 2h | Lee TenantTool de DB, genera tool definitions para AI |
| 5.2.2 | Implementar tool: get_business_info (RAG) | 🔴 | 3h | Busca en ChromaDB con colección del tenant |
| 5.2.3 | Implementar tool: get_business_hours | 🔴 | 1h | Lee de config del tenant en DB |
| 5.2.4 | Implementar tool: collect_lead | 🔴 | 2h | Captura nombre/email/phone, guarda en DB, notifica |
| 5.2.5 | Implementar tool: book_appointment | 🟠 | 3h | Captura fecha/hora/servicio, guarda solicitud, notifica al dueño |
| 5.2.6 | Implementar tool: send_notification | 🟠 | 2h | Envía email al dueño (vía servicio de email) |
| 5.2.7 | Implementar tool: transfer_to_agent (Professional+) | 🟠 | 2h | Solo si tenant tiene Chatwoot, marca handoff |

### 5.3 Handoff a humano (Starter)

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 5.3.1 | Detectar respuesta del dueño (fromMe: true) | 🔴 | 2h | Bot se silencia cuando el dueño responde |
| 5.3.2 | Timeout de silencio (X minutos sin actividad → bot retoma) | 🔴 | 1h | Configurable por tenant |
| 5.3.3 | Notificación al dueño cuando bot necesita humano | 🟠 | 2h | WhatsApp message al número del dueño |

---

## Fase 6 — Billing (Stripe)

> **Epic**: Pagos y suscripciones
> **Objetivo**: el cliente puede pagar y su plan se activa automáticamente
> **Estimación total**: 14-18h

### 6.1 Stripe setup

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 6.1.1 | Crear cuenta Stripe (si no existe) | 🔴 | 0.5h | — |
| 6.1.2 | Configurar Stripe Tax para España (IVA 21%) | 🔴 | 1h | Stripe Tax automático |
| 6.1.3 | Crear productos y precios en Stripe (Starter 29€, Professional 79€, Enterprise 199€) | 🔴 | 0.5h | Suscripciones mensuales |
| 6.1.4 | Configurar webhook endpoint en Stripe | 🔴 | 0.5h | Apunta a bff-saas |

### 6.2 Backend billing

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 6.2.1 | Instalar @stripe/stripe-node en bff-saas | 🔴 | 0.5h | — |
| 6.2.2 | Endpoint: POST /billing/checkout-session | 🔴 | 2h | Crea Stripe Checkout Session con plan seleccionado |
| 6.2.3 | Endpoint: POST /billing/webhook (Stripe webhooks) | 🔴 | 3h | Maneja: checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.deleted |
| 6.2.4 | Lógica: checkout completado → crear tenant + provisioning | 🔴 | 2h | Trigger para toda la cadena de provisioning |
| 6.2.5 | Lógica: pago fallido → suspender tenant | 🟠 | 1h | status = SUSPENDED, bot deja de responder |
| 6.2.6 | Lógica: suscripción cancelada → cancelar tenant | 🟠 | 1h | status = CANCELLED |
| 6.2.7 | Endpoint: GET /billing/portal | 🟠 | 1h | Stripe Customer Portal para gestionar suscripción |

### 6.3 Frontend billing

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 6.3.1 | Página de selección de plan (pricing cards) | 🔴 | 2h | Starter vs Professional, comparativa features |
| 6.3.2 | Redirect a Stripe Checkout | 🔴 | 1h | Clic en plan → redirect a Stripe |
| 6.3.3 | Página de éxito post-pago (redirect desde Stripe) | 🔴 | 1h | "¡Pago confirmado! Configuremos tu bot..." |
| 6.3.4 | Sección de billing en dashboard (plan actual, gestionar suscripción) | 🟡 | 2h | Link a Stripe Customer Portal |

---

## Fase 7 — Provisioning automático

> **Epic**: Provisioning
> **Objetivo**: cuando el cliente paga, todo se configura automáticamente
> **Estimación total**: 10-14h

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 7.1 | Crear ProvisioningService en Platform | 🔴 | 2h | Orquesta todos los pasos |
| 7.2 | Paso 1: crear tenant en DB con config por defecto | 🔴 | 1h | Plan, limits, features, system prompt base |
| 7.3 | Paso 2: crear instancia Evolution API | 🔴 | 1h | POST /instance/create + webhook config |
| 7.4 | Paso 3: crear tools por defecto según plan | 🔴 | 1h | Insertar TenantTool records |
| 7.5 | Paso 4: [Professional+] crear cuenta Chatwoot | 🟠 | 2h | POST /platform/api/v1/accounts |
| 7.6 | Paso 5: [Professional+] crear inbox WhatsApp en Chatwoot | 🟠 | 1h | POST /api/v1/accounts/{id}/inboxes |
| 7.7 | Paso 6: crear colección ChromaDB para RAG del tenant | 🟠 | 1h | Colección vacía, se llena cuando sube info |
| 7.8 | Paso 7: enviar email de bienvenida | 🟡 | 1h | "Tu cuenta está lista, conecta tu WhatsApp" |
| 7.9 | Rollback en caso de error parcial | 🟠 | 2h | Si falla un paso, deshacer los anteriores |
| 7.10 | Test E2E: pago → provisioning → tenant activo | 🔴 | 2h | Flujo completo con Stripe test mode |

---

## Fase 8 — Dashboard frontend

> **Epic**: Dashboard del cliente
> **Objetivo**: el cliente puede ver y configurar su bot desde el panel
> **Estimación total**: 28-34h

### 8.1 Layout y navegación

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 8.1.1 | Layout principal (sidebar + header + content area) | 🔴 | 2h | PrimeNG layout, responsive |
| 8.1.2 | Navegación: Dashboard, Bot Config, WhatsApp, Billing | 🔴 | 1h | Angular Router, lazy loading |
| 8.1.3 | Componente header (nombre tenant, plan badge, avatar) | 🟠 | 1h | — |

### 8.2 Página de Dashboard (home)

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 8.2.1 | Card: estado de WhatsApp (conectado/desconectado) | 🔴 | 2h | Con botón reconectar si desconectado |
| 8.2.2 | Card: mensajes del mes (usado/límite) | 🔴 | 1h | Barra de progreso |
| 8.2.3 | Card: leads capturados (últimos 7 días) | 🟠 | 1h | Contador + lista resumida |
| 8.2.4 | Card: solicitudes de cita (últimas pendientes) | 🟠 | 1h | Lista con estado |
| 8.2.5 | API: GET /dashboard/stats | 🔴 | 2h | Endpoint en bff-saas |

### 8.3 Configuración del bot

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 8.3.1 | Formulario: datos del negocio (nombre, descripción, sector) | 🔴 | 2h | Se usa para generar system prompt |
| 8.3.2 | Formulario: horarios de atención | 🔴 | 2h | Tabla día/hora apertura/cierre |
| 8.3.3 | Formulario: FAQ / información del negocio (texto libre) | 🔴 | 2h | Textarea, se indexa en ChromaDB |
| 8.3.4 | Formulario: mensaje de bienvenida personalizado | 🟠 | 1h | Primer mensaje que envía el bot |
| 8.3.5 | Formulario: nombre del bot | 🟠 | 0.5h | "Hola, soy {botName} de {businessName}" |
| 8.3.6 | Upload de documentos para RAG (PDF, txt) | 🟡 | 3h | Subir docs → indexar en ChromaDB |
| 8.3.7 | API: PATCH /tenant/config | 🔴 | 1h | Actualizar config del tenant |
| 8.3.8 | API: POST /tenant/knowledge (subir docs) | 🟡 | 2h | Upload → Nucleus AI → ChromaDB |

### 8.4 Página WhatsApp

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 8.4.1 | Estado de conexión en tiempo real | 🔴 | 1h | Reutilizar componente ConnectWhatsapp |
| 8.4.2 | Botón reconectar (regenerar QR) | 🔴 | 1h | — |
| 8.4.3 | Info del número conectado | 🟠 | 0.5h | Mostrar +34 XXX XXX XXX |
| 8.4.4 | Historial de conversaciones (últimas 20) | 🟡 | 3h | Lista de conversaciones con preview |

### 8.5 Onboarding wizard

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 8.5.1 | Step 1: Datos del negocio (nombre, sector, descripción) | 🔴 | 2h | PrimeNG Steps component |
| 8.5.2 | Step 2: Conectar WhatsApp (QR) | 🔴 | 1h | Integrar ConnectWhatsapp |
| 8.5.3 | Step 3: Info para el bot (FAQ, horarios) | 🟠 | 2h | Formulario rápido |
| 8.5.4 | Step 4: Probar el bot (enviar mensaje de test) | 🟡 | 2h | "Envía un WhatsApp a tu número para probar" |

---

## Fase 9 — Chatwoot (plan Professional)

> **Epic**: Panel de agentes Chatwoot
> **Objetivo**: tenants Professional tienen Chatwoot con handoff funcional
> **Estimación total**: 16-20h

### 9.1 Chatwoot setup

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 9.1.1 | Deploy Chatwoot self-hosted en docker-compose | 🔴 | 2h | Rails + Sidekiq + Redis + Postgres |
| 9.1.2 | Configurar Chatwoot super admin | 🔴 | 0.5h | Para Platform API access |
| 9.1.3 | Obtener Platform API token | 🔴 | 0.5h | Para crear cuentas programáticamente |

### 9.2 Chatwoot multi-tenant

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 9.2.1 | Crear ChatwootService en Platform (multi-tenant dinámico) | 🔴 | 3h | Clonar de euromoto, adaptar a config desde DB |
| 9.2.2 | Auto-provisioning: crear cuenta Chatwoot por tenant | 🔴 | 2h | POST /platform/api/v1/accounts |
| 9.2.3 | Auto-provisioning: crear inbox API por tenant | 🔴 | 1h | Inbox tipo API para control total |
| 9.2.4 | Sync mensajes WhatsApp → Chatwoot | 🔴 | 2h | Crear contacto + conversación + mensajes |
| 9.2.5 | Webhook Chatwoot → Platform (agent responses) | 🔴 | 2h | message_created, conversation_updated |
| 9.2.6 | Forward respuestas de agente → Evolution API (WhatsApp) | 🔴 | 1h | Agente responde en Chatwoot → llega al cliente por WhatsApp |

### 9.3 Agent handoff

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 9.3.1 | Tool transfer_to_agent: crear/asignar conversación en Chatwoot | 🔴 | 2h | Bot → "Te paso con un agente" |
| 9.3.2 | Detectar asignación de agente → silenciar bot | 🔴 | 1h | handedOffToAgent = true |
| 9.3.3 | Detectar resolución → reactivar bot | 🟠 | 1h | handedOffToAgent = false |
| 9.3.4 | Timeout de handoff (10min sin respuesta → bot retoma) | 🟡 | 1h | Clonar lógica de euromoto |

### 9.4 Dashboard: acceso a Chatwoot

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 9.4.1 | Botón "Abrir panel de agentes" en dashboard | 🔴 | 1h | Link directo a Chatwoot del tenant |
| 9.4.2 | SSO o auto-login a Chatwoot desde dashboard | 🟡 | 2h | Generar token temporal para el usuario |

---

## Fase 10 — Metering y límites

> **Epic**: Control de uso
> **Objetivo**: controlar mensajes por plan, alertas de límite
> **Estimación total**: 8-10h

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 10.1 | Crear MeteringService en Platform | 🔴 | 2h | Incrementar contador por mensaje |
| 10.2 | Check de límite antes de procesar mensaje | 🔴 | 1h | Si messagesUsed >= messagesPerMonth → rechazar |
| 10.3 | Mensaje al usuario cuando se alcanza el límite | 🔴 | 1h | "Has alcanzado el límite de mensajes, contacta con soporte" |
| 10.4 | Reset mensual de contadores | 🟠 | 1h | Cron job primer día del mes |
| 10.5 | Alerta al 80% del límite (email al dueño) | 🟡 | 1h | "Te quedan 200 mensajes este mes" |
| 10.6 | Alerta al 100% del límite (email al dueño) | 🟡 | 1h | "Has agotado tus mensajes, upgrade tu plan" |
| 10.7 | API: GET /dashboard/usage | 🟠 | 1h | Para mostrar en dashboard |
| 10.8 | Widget de uso en dashboard (barra de progreso) | 🟠 | 1h | Reutilizar card de fase 8 |

---

## Fase 11 — Email transaccional

> **Epic**: Notificaciones email
> **Objetivo**: enviar emails de bienvenida, alertas, notificaciones de leads
> **Estimación total**: 6-8h

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 11.1 | Elegir proveedor de email (Resend o Brevo free tier) | 🔴 | 0.5h | Resend: 100 emails/día gratis, Brevo: 300/día |
| 11.2 | Crear EmailService en Platform | 🔴 | 1h | Cliente HTTP al proveedor |
| 11.3 | Template: email de bienvenida | 🟠 | 1h | "Tu cuenta Chatiro está lista" |
| 11.4 | Template: nuevo lead capturado | 🟠 | 1h | "Tienes un nuevo contacto interesado" |
| 11.5 | Template: solicitud de cita | 🟠 | 1h | "Nueva solicitud de cita para {fecha}" |
| 11.6 | Template: alerta de límite de mensajes | 🟡 | 1h | "Te quedan X mensajes" |
| 11.7 | Template: WhatsApp desconectado | 🟠 | 1h | "Tu WhatsApp se ha desconectado, reconecta" |
| 11.8 | Configurar dominio de envío (noreply@chatiro.com) | 🔴 | 1h | DNS records (SPF, DKIM, DMARC) |

---

## Fase 12 — Testing y QA

> **Epic**: Calidad
> **Objetivo**: asegurar que el flujo completo funciona
> **Estimación total**: 10-14h

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 12.1 | Test E2E: registro → pago → provisioning → QR → bot responde | 🔴 | 3h | Flujo completo happy path |
| 12.2 | Test E2E: plan Professional con Chatwoot + handoff | 🔴 | 2h | — |
| 12.3 | Test: límite de mensajes (alcanzar límite, verificar bloqueo) | 🟠 | 1h | — |
| 12.4 | Test: desconexión de WhatsApp (simular, verificar notificación) | 🟠 | 1h | — |
| 12.5 | Test: pago fallido → tenant suspendido | 🟠 | 1h | Con Stripe test cards |
| 12.6 | Test: cancelación de suscripción | 🟠 | 1h | — |
| 12.7 | Test de carga: simular 10 tenants con mensajes concurrentes | 🟡 | 2h | Verificar que el VPS aguanta |
| 12.8 | Revisar seguridad: CORS, rate limiting, input validation | 🔴 | 2h | — |
| 12.9 | Configurar health checks en docker-compose | 🟡 | 1h | Restart automático si cae un servicio |

---

## Fase 13 — Deploy a producción

> **Epic**: Lanzamiento
> **Objetivo**: todo corriendo en Hetzner, listo para clientes reales
> **Estimación total**: 8-10h

| ID | Tarea | Prioridad | Estimación | Notas |
|----|-------|-----------|------------|-------|
| 13.1 | Deploy docker-compose en Hetzner VPS | 🔴 | 2h | docker compose up -d |
| 13.2 | Configurar SSL con Let's Encrypt (certbot + nginx) | 🔴 | 1h | Auto-renewal |
| 13.3 | Configurar Cloudflare → VPS (DNS A records) | 🔴 | 0.5h | api.chatiro.com, chatwoot.chatiro.com |
| 13.4 | Deploy frontend en Cloudflare Pages | 🔴 | 1h | Build Angular + deploy |
| 13.5 | Configurar Infisical con secrets de producción | 🔴 | 1h | Todos los API keys, URLs, tokens |
| 13.6 | Migrar DB de producción (Supabase) | 🔴 | 0.5h | prisma migrate deploy |
| 13.7 | Stripe: activar modo live (salir de test) | 🔴 | 0.5h | Verificar cuenta, activar webhook live |
| 13.8 | Crear tenant de demo/test propio | 🟠 | 1h | Para demos y testing en producción |
| 13.9 | Monitorización básica (uptime, logs) | 🟠 | 1h | Uptimerobot (gratis) + docker logs |
| 13.10 | Backup automático de volúmenes Docker | 🟡 | 1h | Script cron → backup a Hetzner Storage Box |

---

## Resumen por fases

| Fase | Nombre | Estimación | Dependencias |
|------|--------|------------|--------------|
| 1 | Infraestructura y setup | 12-16h | — |
| 2 | Base de datos y auth | 14-18h | Fase 1 |
| 3 | Nucleus AI Service | 6-8h | Fase 1 |
| 4 | WhatsApp (Evolution API) | 18-22h | Fase 1 |
| 5 | Bot Engine | 24-30h | Fases 3, 4 |
| 6 | Billing (Stripe) | 14-18h | Fase 2 |
| 7 | Provisioning automático | 10-14h | Fases 4, 5, 6 |
| 8 | Dashboard frontend | 28-34h | Fases 2, 6 |
| 9 | Chatwoot (Professional) | 16-20h | Fases 5, 7 |
| 10 | Metering y límites | 8-10h | Fase 5 |
| 11 | Email transaccional | 6-8h | Fase 7 |
| 12 | Testing y QA | 10-14h | Todas |
| 13 | Deploy a producción | 8-10h | Todas |
| **TOTAL** | | **174-222h** | |

### Orden de ejecución recomendado

```
Semana 1-2:  Fase 1 (infra) + Fase 2 (DB/auth) + Fase 3 (Nucleus AI)
Semana 3-4:  Fase 4 (WhatsApp) + Fase 5 (Bot Engine)
Semana 5:    Fase 6 (Stripe) + Fase 7 (Provisioning)
Semana 6-7:  Fase 8 (Dashboard)
Semana 7-8:  Fase 9 (Chatwoot) + Fase 10 (Metering)
Semana 8:    Fase 11 (Email) + Fase 12 (Testing) + Fase 13 (Deploy)
```

> **MVP listo en ~8 semanas** trabajando a tiempo completo (1 persona).
