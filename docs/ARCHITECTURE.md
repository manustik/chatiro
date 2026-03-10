# Chatiro — WhatsApp Bot SaaS

> Plataforma SaaS para la creación y gestión de bots de WhatsApp con IA.
> El cliente se registra, conecta su número y tiene un bot funcional en minutos.
>
> **Nombre**: Chatiro
> **Dominio**: chatiro.com / chatiro.io (pendiente de registro)
> **Mercado**: España (expansión internacional futura)

---

## 1. Visión del producto

### Propuesta de valor

Plataforma self-service donde cualquier negocio en España puede:

1. Registrarse y pagar un plan
2. Conectar su número de WhatsApp (escaneando un QR)
3. Tener un bot de IA funcional en minutos
4. Opcionalmente, gestionar conversaciones con agentes humanos vía Chatwoot

### Mercado objetivo

- **Starter**: Autónomos y pequeños negocios (restaurantes, clínicas, talleres)
- **Professional**: PYMEs con equipo de 2-5 personas de soporte
- **Enterprise**: Empresas con equipo de soporte dedicado y necesidad de integraciones

---

## 2. Arquitectura general

### Diagrama de servicios

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (Angular)                     │
│  ┌──────────┐  ┌───────────┐  ┌───────────┐            │
│  │ Landing  │  │ Dashboard │  │ Bot Config│            │
│  │ + Auth   │  │ Analytics │  │ + Tools   │            │
│  └──────────┘  └───────────┘  └───────────┘            │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│               BFF-SaaS (NestJS - :3020)                  │
│  ┌────────────┐  ┌─────────────┐  ┌──────────────┐     │
│  │ Auth       │  │ Tenant Mgmt │  │ Billing      │     │
│  │ (Supabase) │  │ CRUD + Prov.│  │ (Stripe)     │     │
│  └────────────┘  └─────────────┘  └──────────────┘     │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│               PLATFORM (NestJS - :3011)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐    │
│  │ WhatsApp     │  │ Chatwoot     │  │ AI Module  │    │
│  │ (multi-tenant│  │ (multi-tenant│  │ (shared)   │    │
│  │  dinámico)   │  │  dinámico)   │  │            │    │
│  └──────────────┘  └──────────────┘  └────────────┘    │
│  ┌──────────────┐  ┌──────────────┐                     │
│  │ Provisioning │  │ Usage        │                     │
│  │ Service      │  │ Metering     │                     │
│  └──────────────┘  └──────────────┘                     │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│               BOT ENGINE (NestJS - :3030)                │
│  (Genérico, configurado por tenant desde DB)             │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐    │
│  │ Chat Service │  │ Tool Executor│  │ Flow Engine│    │
│  │ (carga config│  │ (tools del   │  │ (purchase, │    │
│  │  por tenant) │  │  tenant)     │  │  service)  │    │
│  └──────────────┘  └──────────────┘  └────────────┘    │
└──────────────────────┬──────────────────────────────────┘
                       │
           ┌───────────┼───────────┐
           ▼           ▼           ▼
    ┌────────────┐ ┌────────┐ ┌────────────┐
    │ Evolution  │ │Chatwoot│ │ Nucleus AI │
    │ API        │ │        │ │ Service    │
    │(self-host) │ │(shared)│ │            │
    └────────────┘ └────────┘ └────────────┘
```

### Cambio fundamental respecto a Euromoto

**Euromoto** (actual): 1 BFF por marca (Talaria, Kayo, B2B), config en env vars.

```
Platform (router) → BFF-Talaria (lógica Talaria)
                  → BFF-Kayo (lógica Kayo)
                  → BFF-B2B (lógica B2B)
```

**Chatiro** (nuevo): 1 Bot Engine genérico, config dinámica desde DB por tenant.

```
Platform (router + tenant manager) → Bot Engine (lógica genérica, config por tenant)
```

Un solo Bot Engine que carga dinámicamente por tenant:
- System prompt (desde DB)
- Tools habilitadas (desde DB)
- Config de Chatwoot (desde DB)
- Config de WhatsApp (desde DB)

---

## 3. WhatsApp: estrategia de conexión

### Comparativa: Evolution API vs Meta Cloud API

| Criterio                | Evolution API (Baileys)                       | Meta Cloud API (oficial)                           |
| ----------------------- | --------------------------------------------- | -------------------------------------------------- |
| **Coste**               | Gratis (self-hosted)                          | Gratis en ventana 24h, ~0.03-0.08€/msg fuera      |
| **Provisioning**        | Manual (escanear QR por cada número)          | API automática (Business Management API)           |
| **Estabilidad**         | Puede caer si Meta actualiza protocolo        | 99.9% SLA                                          |
| **Límites**             | Sin límites oficiales, riesgo de ban          | Rate limits claros, escalables                     |
| **Verificación**        | No necesaria                                  | Business Verification obligatoria                  |
| **Multi-número**        | 1 instancia = 1 número                       | 1 WABA = hasta 20 números                         |
| **España / Legalidad**  | Zona gris (no oficial)                        | 100% legal y soportado                            |

### Estrategia híbrida en 2 fases

**Fase 1 (MVP):** Evolution API
- El cliente conecta su número existente escaneando QR desde nuestro panel
- Cero fricción para empezar (no necesita verificación Meta)
- Se puede lanzar en semanas
- Riesgo: si Meta bloquea el protocolo Baileys, necesitamos migrar

**Fase 2 (producción estable):** Meta Cloud API
- El cliente registra su número vía Embedded Signup de Meta
- Flujo automatizado desde la app
- Necesitamos ser Tech Provider (BSP) o usar un BSP intermedio (360dialog)
- Más fiable para producción a escala

### Números de teléfono: ¿quién lo aporta?

**Recomendación: que el cliente use su propio número.**

- Ya tienen su marca, sus clientes lo conocen
- Menos fricción en el onboarding
- Proveer números españoles (+34) requiere un BSP (360dialog, MessageBird) → complejo y caro
- El cliente es responsable ante Meta de su número

### Flujo de conexión QR (Fase 1 - Evolution API)

```
┌─────────── Frontend (Angular) ───────────────┐
│                                               │
│  1. Cliente clic en "Conectar WhatsApp"       │
│  2. Frontend → BFF-SaaS                       │
│       POST /api/v1/tenant/whatsapp/connect    │
│  3. BFF-SaaS → Platform → Evolution API       │
│       GET /instance/connect/{instance}        │
│       ← QR en base64                          │
│  4. Frontend muestra QR en <img>              │
│  5. Polling cada 3s (o WebSocket)             │
│       GET /api/v1/tenant/whatsapp/status      │
│       → connectionState: open/close           │
│  6. Estado = "open" → ¡Conectado!             │
│       → Guarda phoneNumber del tenant         │
│       → Bot activo                            │
│                                               │
└───────────────────────────────────────────────┘
```

#### Consideraciones del QR

- **Expiración**: el QR de WhatsApp expira ~20s → refrescar automáticamente cada 15s
- **Desconexión**: Evolution envía `CONNECTION_UPDATE` cuando el usuario desvincula → notificar al cliente
- **1 número = 1 instancia**: cada tenant necesita su propia instancia en Evolution
- **Recursos**: cada instancia Evolution consume ~50-100MB RAM → planificar infra
- **Reconexión**: si el servidor Evolution se reinicia, las sesiones se reconectan automáticamente (persiste en store)

#### Mejora futura: WebSocket en vez de polling

En vez de polling cada 3s, usar el webhook `CONNECTION_UPDATE` de Evolution API:

```
Evolution API → CONNECTION_UPDATE → Platform → SSE/WebSocket → Frontend
```

Para MVP el polling funciona perfecto.

---

## 4. Chatwoot: estrategia por tiers

### ¿Chatwoot o WhatsApp Web?

Para un usuario básico (autónomo, negocio pequeño), Chatwoot NO aporta valor suficiente vs WhatsApp Web. Forzarlo genera fricción innecesaria.

Chatwoot aporta valor real cuando hay:
- **Multi-agente**: asignación de conversaciones, colas, equipos
- **Handoff bot → humano** con contexto limpio
- **Métricas**: tiempo de respuesta, resolución, volumen
- **Etiquetas, notas internas, CRM ligero**
- **Automatizaciones**: auto-asignar, macros, SLA
- **Multi-canal** (futuro): WhatsApp + web chat + Instagram + email

| Criterio              | WhatsApp Web       | Chatwoot          |
| --------------------- | ------------------ | ----------------- |
| Curva de aprendizaje  | Ninguna            | Media             |
| Multi-agente          | No (máx 4 disp.)  | Sí                |
| Métricas              | No                 | Sí                |
| Handoff limpio        | No                 | Sí                |
| Coste infra           | 0                  | ~5-10€/mes/tenant |
| Valor para autónomo   | Suficiente         | Overkill          |
| Valor para equipo     | Insuficiente       | Esencial          |

### Decisión: Chatwoot opcional

- **Starter**: SIN Chatwoot → el dueño responde desde WhatsApp Web
- **Professional**: CON Chatwoot → panel de agentes, handoff, métricas
- **Enterprise**: CON Chatwoot + multi-agente + SLA + API

### Flujo Starter (sin Chatwoot)

```
Cliente escribe por WhatsApp
  → Bot responde (Evolution API)
  → Si el bot detecta que necesita humano:
    → Marca conversación como "pendiente de agente"
    → Notificación al dueño (push / email / WhatsApp)
    → El dueño abre WhatsApp Web y responde normal
    → Bot detecta que el dueño respondió (fromMe: true)
    → Bot se calla hasta que pasen X minutos sin actividad
    → Bot retoma el control
```

### Provisioning Chatwoot (Professional/Enterprise)

Usar la API de plataforma de Chatwoot para crear cuentas automáticamente:
- 1 instancia Chatwoot self-hosted compartida
- Cada tenant = 1 cuenta Chatwoot (`POST /platform/api/v1/accounts`)
- Aislamiento total entre tenants
- Se automatiza en el provisioning

---

## 5. Planes y monetización

| Feature                | Starter (29€/mes) | Professional (79€/mes) | Enterprise (199€/mes)  |
| ---------------------- | ------------------ | ---------------------- | ---------------------- |
| Mensajes/mes           | 1.000              | 5.000                  | Ilimitados             |
| Bot WhatsApp           | 1                  | 1                      | Múltiples              |
| Panel Chatwoot         | No                 | Completo               | Completo + API         |
| Modelo IA              | GPT-4o-mini        | GPT-4o-mini            | GPT-4o / Claude        |
| Custom prompt          | No                 | Sí                     | Sí                     |
| Búsqueda web           | No                 | No                     | Sí                     |
| Custom webhook (API)   | No                 | No                     | Sí                     |
| Soporte                | Email              | Email + Chat           | Prioritario            |

### Tools por plan

#### Starter (todas incluidas)
- `get_business_info` — RAG sobre FAQ, servicios, precios del negocio
- `get_business_hours` — Horarios, ubicación, contacto
- `collect_lead` — Capturar datos del cliente (nombre, email, teléfono)
- `book_appointment` — Solicitar cita/reserva (captura datos, notifica al dueño)
- `send_notification` — Enviar email/notificación al dueño

#### Professional (Starter + extras)
- Todo lo de Starter
- `transfer_to_agent` — Transferir a agente humano vía Chatwoot

#### Enterprise (Professional + premium)
- Todo lo de Professional
- `web_search` — Buscar en internet (Nucleus AI)
- `custom_webhook` — Llamar a API externa del cliente (Odoo, CRM, etc.)
- `premium_ai_model` — Usar GPT-4o o Claude en vez de 4o-mini

### Billing

- **Stripe Checkout** para el flujo de pago
- **Stripe Tax** para IVA automático (España)
- **Stripe Webhooks** para activar/suspender tenants
- Metering de mensajes con alertas al 80% y 100% del límite

---

## 6. Flujo de registro del cliente

```
1. Cliente se registra
   → Supabase Auth (email/password o Google)

2. Selecciona plan
   → Stripe Checkout Session

3. Pago confirmado
   → Webhook Stripe → BFF-SaaS

4. Provisioning automático:
   a) Crear tenant en DB (config, features, limits)
   b) [Si Professional+] Crear cuenta Chatwoot (API plataforma)
   c) [Si Professional+] Crear inbox WhatsApp en Chatwoot
   d) Crear instancia Evolution API
   e) Configurar webhook Evolution → Platform
   f) Generar system prompt por defecto
   g) Generar tools por defecto según plan

5. Cliente ve dashboard
   → Paso "Conectar WhatsApp" → escanear QR
   → Bot activo en minutos
```

---

## 7. Modelo de datos

### Schema Prisma (nuevos modelos core)

```prisma
model Tenant {
  id                    String         @id @default(uuid())
  name                  String
  slug                  String         @unique
  ownerId               String         // Supabase user ID
  plan                  Plan           @default(FREE_TRIAL)
  status                TenantStatus   @default(PROVISIONING)

  // Stripe
  stripeCustomerId      String?
  stripeSubscriptionId  String?

  // Bot config
  botName               String         @default("Asistente")
  systemPrompt          String?        @db.Text
  language              String         @default("es")
  welcomeMessage        String?

  // WhatsApp
  whatsappProvider      WhatsAppProvider @default(EVOLUTION)
  whatsappPhoneNumber   String?
  whatsappInstanceId    String?        // Evolution instance name
  whatsappWabaId        String?        // Meta WABA ID (fase 2)

  // Chatwoot (Professional+)
  chatwootAccountId     Int?
  chatwootApiToken      String?
  chatwootInboxId       Int?

  // Usage limits
  messagesPerMonth      Int            @default(1000)
  messagesUsed          Int            @default(0)

  // Features (flexible JSON)
  features              Json           @default("{}")
  // { odooIntegration: false, premiumAI: false, webSearch: false }

  createdAt             DateTime       @default(now())
  updatedAt             DateTime       @updatedAt

  conversations         WhatsAppConversation[]
  tools                 TenantTool[]
  apiKeys               TenantApiKey[]
}

model TenantTool {
  id          String   @id @default(uuid())
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  name        String   // "search_product", "get_company_info", etc.
  description String
  parameters  Json     // JSON Schema de los parámetros
  endpoint    String?  // URL del webhook si es custom tool
  enabled     Boolean  @default(true)
  isPremium   Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model TenantApiKey {
  id          String   @id @default(uuid())
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id])
  key         String   @unique
  name        String
  lastUsedAt  DateTime?
  expiresAt   DateTime?
  createdAt   DateTime @default(now())
}

model WhatsAppConversation {
  id                      BigInt    @id @default(autoincrement())
  tenantId                String
  tenant                  Tenant    @relation(fields: [tenantId], references: [id])
  phoneNumber             String
  chatwootConversationId  Int?
  language                String?
  context                 Json?
  handedOffToAgent        Boolean   @default(false)
  lastAgentResponseAt     DateTime?
  createdAt               DateTime  @default(now())
  updatedAt               DateTime  @updatedAt
  messages                WhatsAppMessageLog[]

  @@unique([tenantId, phoneNumber])
  @@index([tenantId])
  @@index([chatwootConversationId])
}

model WhatsAppMessageLog {
  id              BigInt   @id @default(autoincrement())
  conversationId  BigInt
  conversation    WhatsAppConversation @relation(fields: [conversationId], references: [id])
  messageId       String   @unique
  direction       String   // 'incoming' | 'outgoing'
  content         String   @db.Text
  messageType     String   @default("text")
  intent          String?
  aiResponse      Boolean  @default(false)
  createdAt       DateTime @default(now())
}

model UsageRecord {
  id          String   @id @default(uuid())
  tenantId    String
  month       String   // "2026-03"
  messages    Int      @default(0)
  aiTokensIn  Int      @default(0)
  aiTokensOut Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@unique([tenantId, month])
}

enum Plan {
  FREE_TRIAL
  STARTER
  PROFESSIONAL
  ENTERPRISE
}

enum TenantStatus {
  PROVISIONING
  ACTIVE
  SUSPENDED
  CANCELLED
}

enum WhatsAppProvider {
  EVOLUTION
  META_CLOUD
}
```

---

## 8. Provisioning automático

### Servicio de provisioning (Platform)

```typescript
// provisioning.service.ts

async provisionTenant(tenantId: string): Promise<void> {
  const tenant = await this.prisma.tenant.findUnique({
    where: { id: tenantId },
  });

  // 1. Crear instancia Evolution API
  const instanceName = `saas-${tenant.slug}`;
  await this.evolution.createInstance({
    instanceName,
    webhook: {
      url: `${PLATFORM_URL}/api/v1/whatsapp/webhook/${tenant.slug}`,
      events: ['MESSAGES_UPSERT', 'CONNECTION_UPDATE'],
    },
  });

  // 2. [Professional+] Crear cuenta Chatwoot
  let chatwootData = {};
  if (['PROFESSIONAL', 'ENTERPRISE'].includes(tenant.plan)) {
    const account = await this.chatwoot.createAccount({
      name: tenant.name,
    });

    const inbox = await this.chatwoot.createInbox(account.id, {
      name: `WhatsApp - ${tenant.name}`,
      channel: { type: 'api' },
    });

    chatwootData = {
      chatwootAccountId: account.id,
      chatwootApiToken: account.api_token,
      chatwootInboxId: inbox.id,
    };
  }

  // 3. Guardar config
  await this.prisma.tenant.update({
    where: { id: tenantId },
    data: {
      whatsappInstanceId: instanceName,
      ...chatwootData,
      status: 'ACTIVE',
    },
  });

  // 4. Generar tools por defecto según plan
  await this.createDefaultTools(tenantId, tenant.plan);
}
```

### Servicio de conexión WhatsApp

```typescript
// whatsapp-provisioning.service.ts

async getConnectionQR(tenantSlug: string): Promise<{ qrCode: string }> {
  const tenant = await this.getTenant(tenantSlug);
  const instanceName = tenant.whatsappInstanceId;

  // Crear instancia si no existe aún
  if (!instanceName) {
    await this.provisionWhatsApp(tenant);
  }

  const response = await this.evolution.httpClient.get(
    `/instance/connect/${instanceName}`,
  );

  return { qrCode: response.data.base64 };
}

async getConnectionStatus(tenantSlug: string): Promise<{
  status: 'disconnected' | 'connecting' | 'connected';
  phoneNumber?: string;
}> {
  const tenant = await this.getTenant(tenantSlug);
  const instanceName = tenant.whatsappInstanceId;

  const response = await this.evolution.httpClient.get(
    `/instance/connectionState/${instanceName}`,
  );

  // Si se acaba de conectar, guardar el número
  if (response.data.state === 'open' && !tenant.whatsappPhoneNumber) {
    const info = await this.evolution.httpClient.get(
      `/instance/fetchInstances?instanceName=${instanceName}`,
    );
    const phone = info.data[0]?.owner;

    await this.prisma.tenant.update({
      where: { id: tenant.id },
      data: { whatsappPhoneNumber: phone },
    });

    return { status: 'connected', phoneNumber: phone };
  }

  const statusMap = {
    open: 'connected',
    close: 'disconnected',
    connecting: 'connecting',
  } as const;

  return { status: statusMap[response.data.state] ?? 'disconnected' };
}
```

---

## 9. Componente Angular: conectar WhatsApp

```typescript
// connect-whatsapp.component.ts

@Component({
  selector: 'app-connect-whatsapp',
  standalone: true,
  template: `
    @switch (status()) {
      @case ('loading') {
        <p>Generando código QR...</p>
      }
      @case ('scan') {
        <div class="qr-container">
          <h3>Escanea el QR con WhatsApp</h3>
          <p>Abre WhatsApp → Dispositivos vinculados → Vincular dispositivo</p>
          <img [src]="qrImage()" alt="QR WhatsApp" />
          <p class="hint">El QR se actualiza automáticamente</p>
        </div>
      }
      @case ('connected') {
        <div class="success">
          <h3>¡WhatsApp conectado!</h3>
          <p>Número: {{ phoneNumber() }}</p>
          <p>Tu bot ya está activo.</p>
        </div>
      }
      @case ('error') {
        <p>Error al conectar. <button (click)="retry()">Reintentar</button></p>
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectWhatsappComponent implements OnDestroy {
  private api = inject(TenantApiService);

  status = signal<'loading' | 'scan' | 'connected' | 'error'>('loading');
  qrImage = signal<string>('');
  phoneNumber = signal<string>('');

  private pollingInterval?: ReturnType<typeof setInterval>;
  private qrRefreshInterval?: ReturnType<typeof setInterval>;

  constructor() {
    this.connect();
  }

  async connect() {
    try {
      this.status.set('loading');
      const { qrCode } = await this.api.getWhatsAppQR();
      this.qrImage.set(`data:image/png;base64,${qrCode}`);
      this.status.set('scan');
      this.startPolling();
      this.startQRRefresh();
    } catch {
      this.status.set('error');
    }
  }

  private startPolling() {
    this.pollingInterval = setInterval(async () => {
      const { status, phoneNumber } = await this.api.getWhatsAppStatus();
      if (status === 'connected') {
        this.status.set('connected');
        this.phoneNumber.set(phoneNumber!);
        this.cleanup();
      }
    }, 3000);
  }

  private startQRRefresh() {
    // QR expira ~20s, refrescar cada 15s
    this.qrRefreshInterval = setInterval(async () => {
      if (this.status() !== 'scan') return;
      const { qrCode } = await this.api.getWhatsAppQR();
      this.qrImage.set(`data:image/png;base64,${qrCode}`);
    }, 15000);
  }

  retry() {
    this.connect();
  }

  private cleanup() {
    clearInterval(this.pollingInterval);
    clearInterval(this.qrRefreshInterval);
  }

  ngOnDestroy() {
    this.cleanup();
  }
}
```

---

## 10. Tenant routing: cómo llegan los mensajes

### Flujo de mensaje entrante

```
1. Usuario envía WhatsApp al número del tenant
2. Evolution API recibe el mensaje
3. Evolution envía webhook MESSAGES_UPSERT a:
   POST {PLATFORM_URL}/api/v1/whatsapp/webhook/{tenant-slug}
4. Platform:
   a) Identifica tenant por slug en la URL
   b) Carga config del tenant desde DB (en caché)
   c) Valida mensaje (deduplicación, filtros)
   d) Reenvía al Bot Engine con header x-tenant-id
5. Bot Engine:
   a) Carga system prompt del tenant (caché)
   b) Carga tools habilitadas del tenant (caché)
   c) Ejecuta chat completion con AI Service
   d) Si hay tool_calls → ejecuta tools
   e) Envía respuesta vía Platform → Evolution API
   f) [Professional+] Sincroniza con Chatwoot del tenant
```

### Handoff a humano

**Starter (sin Chatwoot):**
```
Bot detecta necesidad de humano
  → Marca conversación como pendiente
  → Notifica al dueño (email / WhatsApp al dueño)
  → Dueño responde desde WhatsApp Web (fromMe: true)
  → Bot detecta respuesta del dueño → se silencia
  → Tras X minutos sin actividad → bot retoma
```

**Professional+ (con Chatwoot):**
```
Bot detecta necesidad de humano
  → Crea/actualiza conversación en Chatwoot
  → Agente asigna conversación en Chatwoot
  → handedOffToAgent = true → bot se silencia
  → Agente responde vía Chatwoot → forwarded a WhatsApp
  → Agente resuelve → handedOffToAgent = false → bot retoma
```

---

## 11. Consideraciones para España

### RGPD
- Consentimiento explícito para tratamiento de datos
- DPA (Data Processing Agreement) con Meta si se usa Cloud API
- Política de privacidad accesible
- Derecho de supresión: poder borrar datos de un contacto

### Facturación
- Stripe soporta España con IVA automático (Stripe Tax)
- Facturas conformes a normativa española

### Meta Business Verification (Fase 2)
- El cliente necesita verificar su business en Meta
- Nosotros guiamos el proceso desde el dashboard

---

## 12. Infraestructura y deployment

### Filosofía: indie hacker, coste mínimo, máximo control

Chatiro está pensado para ser operado por una persona sola. La infraestructura prioriza
simplicidad y coste bajo sobre alta disponibilidad enterprise.

### Qué se hostea vs qué es gestionado

#### Servicios gestionados (que otro los mantenga)

| Servicio          | Proveedor              | Coste          | Por qué                                      |
| ----------------- | ---------------------- | -------------- | --------------------------------------------- |
| Base de datos     | Supabase (free → pro)  | 0-25$/mes      | Auth incluido, backups automáticos            |
| Secrets           | Infisical Cloud        | 0$             | Free tier: 200 secrets, suficiente para MVP   |
| Payments          | Stripe                 | % por tx       | Sin alternativa viable                        |
| DNS + CDN         | Cloudflare             | 0$             | DNS gratis, proxy, SSL, DDoS protection       |
| Frontend hosting  | Cloudflare Pages       | 0$             | Angular compilado = archivos estáticos        |

#### Servicios self-hosted (en nuestro VPS)

| Servicio                               | RAM estimada                | Por qué self-host                   |
| -------------------------------------- | --------------------------- | ----------------------------------- |
| Chatiro Platform (NestJS)              | ~384MB                      | Nuestro código, nuestro control     |
| Chatiro Bot Engine (NestJS)            | ~384MB                      | Nuestro código, nuestro control     |
| Chatiro BFF-SaaS (NestJS)             | ~256MB                      | Nuestro código, nuestro control     |
| Evolution API                          | ~256MB base + 80MB/tenant   | No hay versión cloud viable         |
| Chatwoot (Rails + Sidekiq)            | ~1.5GB + 512MB              | Cloud es carísimo (99$/mes mínimo)  |
| Redis (para Chatwoot)                  | ~128MB                      | Requerido por Chatwoot              |
| PostgreSQL (solo Chatwoot)             | ~256MB                      | DB local de Chatwoot                |
| Nucleus AI Service                     | ~384MB                      | Nuestro servicio de IA              |
| Nginx (reverse proxy)                  | ~128MB                      | Routing, SSL termination            |

### Proveedor recomendado: Hetzner

| Plan          | Specs                         | Coste     | Capacidad              |
| ------------- | ----------------------------- | --------- | ---------------------- |
| **CX32**      | 4 vCPU, 8GB RAM, 160GB SSD   | **~8€/mes**  | Hasta ~30-40 tenants   |
| **CX42**      | 4 vCPU, 16GB RAM, 320GB SSD  | **~15€/mes** | Hasta ~80-100 tenants  |

**Por qué Hetzner:**
- Mejor precio/rendimiento en EU
- Servidores en Alemania/Finlandia → RGPD friendly
- Usado por el 90% de indie hackers europeos
- Buen uptime, red estable

Alternativas consideradas y descartadas:
- **Contabo** (12€/mes, 16GB): más RAM pero peor red y soporte
- **Netcup** (8€/mes, 8GB): comparable, menos conocido
- **OVH** (12€/mes, 8GB): más caro para lo que da
- **DigitalOcean** (48$/mes, 8GB): demasiado caro
- **AWS/GCP/Azure** (60-150$/mes): overkill para empezar solo

### Distribución de recursos en VPS 8GB

```
┌──────────────────────────────────────┐
│       Hetzner VPS CX32 (8GB RAM)     │
│                                      │
│  Docker Compose                      │
│  ├── nginx (reverse proxy)   128MB   │
│  ├── chatiro-platform        384MB   │
│  ├── chatiro-bot-engine      384MB   │
│  ├── chatiro-bff-saas        256MB   │
│  ├── evolution-api           256MB   │
│  │   └── + ~80MB por tenant          │
│  ├── chatwoot (rails+puma)  1.5GB    │
│  ├── chatwoot-sidekiq        512MB   │
│  ├── redis                   128MB   │
│  ├── nucleus-ai              384MB   │
│  └── postgres (chatwoot)     256MB   │
│                                      │
│  Total base: ~4.2GB                  │
│  Libre para tenants: ~3.8GB         │
│  ≈ 30-40 tenants cómodamente        │
│                                      │
│  DB principal → Supabase (externo)   │
│  Frontend → Cloudflare Pages         │
│  Secrets → Infisical Cloud           │
└──────────────────────────────────────┘
```

### Coste total mensual (MVP)

| Concepto                    | Coste/mes |
| --------------------------- | --------- |
| Hetzner VPS CX32 (8GB)     | 8€        |
| Supabase (free tier)        | 0€        |
| Infisical Cloud (free tier) | 0€        |
| Cloudflare (DNS + Pages)    | 0€        |
| Dominio chatiro.com/.io     | ~1€       |
| **Total**                   | **~9€/mes** |

> Con **1 solo cliente Starter (29€/mes)** ya se cubre toda la infra.
> Con **4 clientes** ya hay margen operativo.

### Estrategia de escalado

| Trigger                        | Acción                                         | Coste nuevo   |
| ------------------------------ | ---------------------------------------------- | ------------- |
| 30+ tenants                    | Subir a Hetzner CX42 (16GB)                   | 15€/mes       |
| 50+ tenants                    | Split en 2 VPS (apps + servicios pesados)      | ~20€/mes      |
| 100+ tenants                   | Considerar Kubernetes o Hetzner Cloud          | ~40-60€/mes   |
| Supabase free se queda corto   | Pasar a Supabase Pro                           | +25$/mes      |

#### Split en 2 VPS (cuando sea necesario)

```
VPS 1 (~4€/mes) — Aplicaciones
  ├── Chatiro Platform
  ├── Chatiro Bot Engine
  ├── Chatiro BFF-SaaS
  ├── Nginx
  └── Nucleus AI Service

VPS 2 (~8€/mes) — Servicios pesados
  ├── Evolution API (todas las instancias)
  ├── Chatwoot + Sidekiq
  ├── Redis
  └── PostgreSQL (Chatwoot)
```

### Estimación de recursos por tenant

| Componente           | RAM         | Notas                                    |
| -------------------- | ----------- | ---------------------------------------- |
| Instancia Evolution  | ~80MB       | Por número conectado                     |
| Cuenta Chatwoot      | Compartida  | 1 instancia Chatwoot para todos          |
| Bot Engine           | Compartida  | Stateless, config en caché               |
| Base de datos        | Compartida  | PostgreSQL (Supabase) con tenant field   |

### Escalabilidad por servicio

- **Evolution API**: escala horizontal con múltiples instancias del servicio
- **Bot Engine**: stateless → escala con réplicas
- **Platform**: stateless → escala con réplicas
- **Chatwoot**: self-hosted, escala según docs de Chatwoot
- **DB**: single PostgreSQL en Supabase, particionar si >10K tenants

---

## 13. Stack tecnológico

| Capa               | Tecnología                                      |
| ------------------- | ----------------------------------------------- |
| Frontend            | Angular 19, PrimeNG 19, Signals, Standalone     |
| BFF-SaaS            | NestJS 11, Prisma 6                             |
| Platform            | NestJS 11, Prisma 6 (reutilizado de Euromoto)   |
| Bot Engine           | NestJS 11 (evolución del BFF-Talaria)           |
| Base de datos        | PostgreSQL (Supabase)                           |
| Auth                 | Supabase Auth                                   |
| Payments             | Stripe (Checkout + Webhooks + Tax)              |
| WhatsApp (Fase 1)    | Evolution API (self-hosted en Hetzner)          |
| WhatsApp (Fase 2)    | Meta Cloud API                                  |
| Chat panel           | Chatwoot (self-hosted en Hetzner)               |
| AI                   | Nucleus AI Service (OpenRouter → GPT-4o-mini)   |
| Secrets              | Infisical Cloud (free tier)                     |
| Hosting backend      | Hetzner VPS + Docker Compose                    |
| Hosting frontend     | Cloudflare Pages (gratis)                       |
| DNS + CDN            | Cloudflare                                      |
| Monorepo             | pnpm workspaces                                 |
| Linter               | Biome                                           |

---

## 14. Roadmap

### Fase 1 — MVP (4-6 semanas)

- [ ] Frontend: landing + registro + dashboard mínimo
- [ ] BFF-SaaS: tenant CRUD + Stripe checkout
- [ ] Platform: provisioning con Evolution API
- [ ] Bot Engine genérico (config desde DB)
- [ ] Conexión WhatsApp vía QR desde dashboard
- [ ] Chatwoot compartido (cuenta por tenant, solo Professional+)
- [ ] Stripe: plans Starter + Professional
- [ ] Handoff básico (Starter: fromMe detection / Professional: Chatwoot)

### Fase 2 — Producción estable (2-3 meses)

- [ ] Meta Cloud API (Embedded Signup)
- [ ] Custom tools por tenant (webhook-based)
- [ ] Analytics y métricas de uso
- [ ] Metering de mensajes + alertas de límite
- [ ] Plan Enterprise + features premium
- [ ] Custom system prompts desde dashboard

### Fase 3 — Escala

- [ ] Marketplace de tools/integraciones
- [ ] Bot web (widget embeddable, además de WhatsApp)
- [ ] White-label para agencias
- [ ] API pública para integraciones custom
- [ ] Multi-idioma (expandir fuera de España)

---

## 15. Estructura del monorepo (propuesta)

```
chatiro/
├── docs/
│   └── ARCHITECTURE.md              # Este documento
├── docker/
│   ├── docker-compose.yml           # Todos los servicios
│   ├── docker-compose.dev.yml       # Override para desarrollo local
│   ├── nginx/
│   │   └── nginx.conf               # Reverse proxy config
│   └── .env.example                 # Variables de entorno de ejemplo
├── backend/
│   ├── platform/                    # Core multi-tenant (reutilizado de Euromoto)
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── whatsapp/        # Multi-tenant dinámico (DB)
│   │   │   │   ├── chatwoot/        # Multi-tenant dinámico (DB)
│   │   │   │   ├── ai/              # Shared AI client
│   │   │   │   ├── provisioning/    # Tenant provisioning automático
│   │   │   │   └── metering/        # Usage tracking
│   │   │   └── prisma/
│   │   ├── prisma/
│   │   │   └── schema.prisma
│   │   └── Dockerfile
│   ├── bff-saas/                    # API para el dashboard del cliente
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/            # Supabase auth
│   │   │   │   ├── tenant/          # Tenant CRUD
│   │   │   │   ├── billing/         # Stripe integration
│   │   │   │   └── dashboard/       # Analytics, config
│   │   │   └── main.ts
│   │   └── Dockerfile
│   └── bot-engine/                  # Motor genérico de bots
│       ├── src/
│       │   ├── modules/
│       │   │   ├── chat/            # Chat service (config por tenant)
│       │   │   ├── tools/           # Tool executor (dinámico)
│       │   │   └── flows/           # Flow engine
│       │   └── main.ts
│       └── Dockerfile
├── frontend/
│   └── dashboard/                   # Angular 19 app → deploy en Cloudflare Pages
│       └── src/
│           └── app/
│               ├── pages/
│               │   ├── landing/
│               │   ├── auth/
│               │   ├── onboarding/
│               │   ├── dashboard/
│               │   ├── bot-config/
│               │   └── billing/
│               └── ...
├── libs/
│   ├── dtos/                        # Shared DTOs (Zod)
│   └── utils/                       # Shared utilities
├── package.json
├── pnpm-workspace.yaml
└── biome.json
```

---

## 16. Contexto regulatorio: Meta y chatbots en Europa (marzo 2026)

Desde marzo 2026, Meta permite chatbots de IA rivales en WhatsApp en Europa, pero
cobrando entre **€0.049 y €0.132 por mensaje "non-template"**.

**Impacto en Chatiro:**
- **Fase 1 (Evolution API):** NO afecta — no pasamos por la Business API de Meta
- **Fase 2 (Meta Cloud API):** coste adicional por mensaje a tener en cuenta en pricing
- **Conclusión:** refuerza la estrategia de empezar con Evolution API

Fuente: [TechCrunch - Meta will allow rival AI chatbots on WhatsApp in Europe](https://techcrunch.com/2026/03/05/meta-will-allow-rival-ai-chatbots-on-whatsapp-in-europe-but-for-a-fee/)
