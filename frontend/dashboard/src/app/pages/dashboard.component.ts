import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MessageSquare, Wifi, WifiOff, Bot, CreditCard, ArrowUpRight, TrendingUp, Phone, FileText, Plus, AlertTriangle } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, LucideAngularModule],
  template: `
    @if (tenants().length) {
      <div class="dashboard">
        <div class="header">
          <div>
            <h1>Bienvenido de nuevo</h1>
            <p class="subtitle">Resumen de tu cuenta</p>
          </div>
          <div class="plan-badge">{{ tenants()[0].plan.replace('_', ' ') }}</div>
        </div>

        <!-- Account-level stats -->
        <div class="stats-grid">
          <!-- Messages (pool across all bots) -->
          <div class="glass-card stat-card">
            <div class="stat-icon accent">
              <lucide-icon [img]="MessageIcon" [size]="22"></lucide-icon>
            </div>
            <div class="stat-body">
              <span class="stat-label">Mensajes del mes</span>
              <span class="stat-value">{{ totalMessagesUsed().toLocaleString() }}</span>
              <div class="progress-container">
                <div class="progress-bar">
                  <div class="progress-fill" [style.width.%]="messagePercent()"></div>
                </div>
                <span class="progress-text">{{ messagePercent() }}% de {{ messagesPerMonth().toLocaleString() }}</span>
              </div>
            </div>
          </div>

          <!-- Bots count -->
          <div class="glass-card stat-card">
            <div class="stat-icon accent">
              <lucide-icon [img]="BotIcon" [size]="22"></lucide-icon>
            </div>
            <div class="stat-body">
              <span class="stat-label">Chatbots activos</span>
              <span class="stat-value">{{ tenants().length }}</span>
              <span class="stat-detail">
                {{ connectedCount() }} conectados a WhatsApp
              </span>
            </div>
          </div>

          <!-- Plan -->
          <div class="glass-card stat-card">
            <div class="stat-icon accent">
              <lucide-icon [img]="PlanIcon" [size]="22"></lucide-icon>
            </div>
            <div class="stat-body">
              <span class="stat-label">Plan actual</span>
              <span class="stat-value">{{ tenants()[0].plan.replace('_', ' ') }}</span>
              <span class="stat-detail">
                <lucide-icon [img]="TrendingIcon" [size]="14"></lucide-icon>
                {{ messagesPerMonth().toLocaleString() }} msg/mes
              </span>
            </div>
          </div>
        </div>

        @if (messagePercent() >= 80) {
          <div class="usage-warning" [class.critical]="messagePercent() >= 100">
            <lucide-icon [img]="WarningIcon" [size]="18"></lucide-icon>
            @if (messagePercent() >= 100) {
              <span>Has alcanzado el limite de mensajes de tu plan. El bot no respondera hasta el proximo mes o hasta que mejores tu plan.</span>
            } @else {
              <span>Llevas el {{ messagePercent() }}% de tus mensajes mensuales. Considera mejorar tu plan para no quedarte sin servicio.</span>
            }
          </div>
        }

        <!-- Bots list -->
        <div class="section">
          <div class="section-header">
            <h2>Tus chatbots</h2>
            <a routerLink="/bot-config" [queryParams]="{ newBot: true }" class="btn-outline-sm">
              <lucide-icon [img]="PlusIcon" [size]="14"></lucide-icon>
              Nuevo bot
            </a>
          </div>

          <div class="bots-grid">
            @for (t of tenants(); track t.id) {
              <div class="glass-card bot-card">
                <div class="bot-card-header">
                  <div class="bot-avatar" [class.connected]="t.whatsappConnected">
                    <lucide-icon [img]="BotIcon" [size]="22"></lucide-icon>
                  </div>
                  <div class="bot-info">
                    <span class="bot-name">{{ t.botName || t.name }}</span>
                    @if (t.sector) {
                      <span class="bot-sector">{{ t.sector }}</span>
                    }
                  </div>
                  <div class="bot-status" [class.online]="t.whatsappConnected">
                    <span class="status-dot"></span>
                    {{ t.whatsappConnected ? 'Online' : 'Offline' }}
                  </div>
                </div>

                <div class="bot-card-stats">
                  <div class="bot-stat">
                    <lucide-icon [img]="MessageIcon" [size]="14"></lucide-icon>
                    <span>{{ t.messagesUsed?.toLocaleString() || 0 }} mensajes</span>
                  </div>
                  @if (t.whatsappConnected && t.whatsappPhoneNumber) {
                    <div class="bot-stat">
                      <lucide-icon [img]="PhoneIcon" [size]="14"></lucide-icon>
                      <span>{{ t.whatsappPhoneNumber }}</span>
                    </div>
                  }
                  <div class="bot-stat">
                    <lucide-icon [img]="FileIcon" [size]="14"></lucide-icon>
                    <span>{{ t.knowledgeDocsCount || 0 }} documentos</span>
                  </div>
                </div>

                <div class="bot-card-actions">
                  <a routerLink="/bot-config" [queryParams]="{ bot: t.id }" class="card-link">
                    Configurar
                    <lucide-icon [img]="ArrowIcon" [size]="14"></lucide-icon>
                  </a>
                  @if (!t.whatsappConnected) {
                    <a routerLink="/whatsapp" [queryParams]="{ bot: t.id }" class="card-link">
                      Conectar WhatsApp
                      <lucide-icon [img]="ArrowIcon" [size]="14"></lucide-icon>
                    </a>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    } @else if (loading()) {
      <div class="loading-state">
        <div class="loading-spinner"></div>
        <p>Cargando dashboard...</p>
      </div>
    } @else {
      <div class="empty-state glass-card">
        <p>No tienes un negocio configurado.</p>
        <a routerLink="/onboarding" class="btn-primary">Configurar ahora</a>
      </div>
    }
  `,
  styles: `
    .dashboard {
      width: 100%;
    }

    .header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 32px;
    }

    h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }

    .subtitle {
      margin: 6px 0 0;
      color: var(--text-secondary);
      font-size: 15px;
    }

    .plan-badge {
      padding: 6px 16px;
      border-radius: 100px;
      background: var(--accent-glow);
      border: 1px solid rgba(108, 92, 231, 0.3);
      color: var(--accent-light);
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }

    @media (max-width: 900px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }
    }

    .stat-card {
      padding: 24px;
      display: flex;
      gap: 16px;
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.accent {
        background: var(--accent-glow);
        color: var(--accent-light);
      }
    }

    .stat-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      flex: 1;
    }

    .stat-label {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
    }

    .stat-value {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }

    .stat-detail {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--text-secondary);
      margin-top: 2px;
    }

    .progress-container {
      margin-top: 6px;
    }

    .progress-bar {
      height: 6px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: 3px;
      background: linear-gradient(90deg, var(--accent), var(--accent-light));
      transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .progress-text {
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 4px;
    }

    .usage-warning {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 18px;
      margin-top: 20px;
      border-radius: var(--radius-sm);
      background: rgba(253, 203, 110, 0.08);
      border: 1px solid rgba(253, 203, 110, 0.2);
      color: var(--warning);
      font-size: 13px;
      line-height: 1.5;

      &.critical {
        background: rgba(255, 107, 107, 0.08);
        border-color: rgba(255, 107, 107, 0.2);
        color: var(--danger);
      }
    }

    /* Section */
    .section {
      margin-top: 40px;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }

    .btn-outline-sm {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      transition: all 0.2s ease;

      &:hover {
        border-color: var(--accent);
        color: var(--accent-light);
        background: var(--accent-glow);
      }
    }

    /* Bots grid */
    .bots-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 20px;
    }

    .bot-card {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .bot-card-header {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .bot-avatar {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-muted);
      flex-shrink: 0;
      transition: all 0.2s ease;

      &.connected {
        background: var(--success-glow);
        color: var(--success);
      }
    }

    .bot-info {
      flex: 1;
      min-width: 0;
    }

    .bot-name {
      display: block;
      font-size: 16px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bot-sector {
      display: block;
      font-size: 13px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .bot-status {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
      flex-shrink: 0;

      &.online {
        color: var(--success);
      }
    }

    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--text-muted);

      .online & {
        background: var(--success);
        box-shadow: 0 0 8px var(--success-glow);
      }
    }

    .bot-card-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
    }

    .bot-stat {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .bot-card-actions {
      display: flex;
      gap: 16px;
      padding-top: 4px;
      border-top: 1px solid var(--border-glass);
    }

    .card-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 600;
      color: var(--accent-light);
      text-decoration: none;
      transition: gap 0.2s ease;

      &:hover {
        gap: 8px;
      }
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 300px;
      gap: 16px;
      color: var(--text-secondary);
    }

    .loading-spinner {
      width: 36px;
      height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .empty-state {
      padding: 48px;
      text-align: center;
      max-width: 400px;
      color: var(--text-secondary);
    }

    .btn-primary {
      display: inline-block;
      padding: 10px 24px;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
      margin-top: 12px;
      transition: all 0.2s ease;

      &:hover {
        background: var(--accent-light);
        transform: translateY(-1px);
      }
    }
  `,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  tenants = signal<any[]>([]);
  loading = signal(true);

  totalMessagesUsed = computed(() =>
    this.tenants().reduce((sum, t) => sum + (t.messagesUsed || 0), 0),
  );

  messagesPerMonth = computed(() =>
    this.tenants()[0]?.messagesPerMonth || 0,
  );

  messagePercent = computed(() => {
    const limit = this.messagesPerMonth();
    if (!limit) return 0;
    return Math.min(100, Math.round((this.totalMessagesUsed() / limit) * 100));
  });

  connectedCount = computed(() =>
    this.tenants().filter((t) => t.whatsappConnected).length,
  );

  WarningIcon = AlertTriangle;

  ngOnInit() {
    this.api.getMyTenant().subscribe({
      next: (res) => {
        const tenants = res.tenants || (res.tenant ? [res.tenant] : []);
        this.tenants.set(tenants);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  WifiIcon = Wifi;
  WifiOffIcon = WifiOff;
  MessageIcon = MessageSquare;
  BotIcon = Bot;
  PlanIcon = CreditCard;
  ArrowIcon = ArrowUpRight;
  TrendingIcon = TrendingUp;
  PhoneIcon = Phone;
  FileIcon = FileText;
  PlusIcon = Plus;
}
