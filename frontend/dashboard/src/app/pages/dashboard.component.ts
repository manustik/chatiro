import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MessageSquare, Wifi, WifiOff, Bot, CreditCard, ArrowUpRight, TrendingUp, Phone } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, LucideAngularModule],
  template: `
    @if (tenant(); as t) {
      <div class="dashboard">
        <div class="header">
          <div>
            <h1>Bienvenido de nuevo</h1>
            <p class="subtitle">{{ t.name }} — {{ t.botName || 'Bot sin configurar' }}</p>
          </div>
          <div class="plan-badge">{{ t.plan.replace('_', ' ') }}</div>
        </div>

        <div class="stats-grid">
          <!-- WhatsApp Status -->
          <div class="glass-card stat-card" [class.connected]="t.whatsappConnected">
            <div class="stat-icon" [class.success]="t.whatsappConnected" [class.warning]="!t.whatsappConnected">
              @if (t.whatsappConnected) {
                <lucide-icon [img]="WifiIcon" [size]="22"></lucide-icon>
              } @else {
                <lucide-icon [img]="WifiOffIcon" [size]="22"></lucide-icon>
              }
            </div>
            <div class="stat-body">
              <span class="stat-label">WhatsApp</span>
              <span class="stat-value">
                @if (t.whatsappConnected) {
                  Conectado
                } @else {
                  Desconectado
                }
              </span>
              @if (t.whatsappConnected && t.whatsappPhoneNumber) {
                <span class="stat-detail">
                  <lucide-icon [img]="PhoneIcon" [size]="14"></lucide-icon>
                  {{ t.whatsappPhoneNumber }}
                </span>
              } @else {
                <a routerLink="/whatsapp" class="stat-link">
                  Conectar ahora
                  <lucide-icon [img]="ArrowIcon" [size]="14"></lucide-icon>
                </a>
              }
            </div>
          </div>

          <!-- Messages -->
          <div class="glass-card stat-card">
            <div class="stat-icon accent">
              <lucide-icon [img]="MessageIcon" [size]="22"></lucide-icon>
            </div>
            <div class="stat-body">
              <span class="stat-label">Mensajes del mes</span>
              <span class="stat-value">{{ t.messagesUsed.toLocaleString() }}</span>
              <div class="progress-container">
                <div class="progress-bar">
                  <div class="progress-fill" [style.width.%]="messagePercent()"></div>
                </div>
                <span class="progress-text">{{ messagePercent() }}% de {{ t.messagesPerMonth.toLocaleString() }}</span>
              </div>
            </div>
          </div>

          <!-- Bot Config -->
          <div class="glass-card stat-card">
            <div class="stat-icon accent">
              <lucide-icon [img]="BotIcon" [size]="22"></lucide-icon>
            </div>
            <div class="stat-body">
              <span class="stat-label">Bot</span>
              <span class="stat-value">{{ t.botName || 'Sin configurar' }}</span>
              @if (t.sector) {
                <span class="stat-detail">{{ t.sector }}</span>
              }
              <a routerLink="/bot-config" class="stat-link">
                Configurar
                <lucide-icon [img]="ArrowIcon" [size]="14"></lucide-icon>
              </a>
            </div>
          </div>

          <!-- Plan -->
          <div class="glass-card stat-card">
            <div class="stat-icon accent">
              <lucide-icon [img]="PlanIcon" [size]="22"></lucide-icon>
            </div>
            <div class="stat-body">
              <span class="stat-label">Plan actual</span>
              <span class="stat-value">{{ t.plan.replace('_', ' ') }}</span>
              <span class="stat-detail">
                <lucide-icon [img]="TrendingIcon" [size]="14"></lucide-icon>
                {{ t.messagesPerMonth.toLocaleString() }} msg/mes
              </span>
            </div>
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
      max-width: 1200px;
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
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 20px;
    }

    .stat-card {
      padding: 24px;
      display: flex;
      gap: 16px;

      &.connected {
        border-color: rgba(0, 210, 160, 0.2);
      }
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.success {
        background: var(--success-glow);
        color: var(--success);
      }
      &.warning {
        background: var(--warning-glow);
        color: var(--warning);
      }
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

    .stat-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      font-weight: 600;
      color: var(--accent-light);
      text-decoration: none;
      margin-top: 4px;
      transition: gap 0.2s ease;

      &:hover {
        gap: 8px;
      }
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
  tenant = signal<any>(null);
  loading = signal(true);

  messagePercent = computed(() => {
    const t = this.tenant();
    if (!t) return 0;
    return Math.min(100, Math.round((t.messagesUsed / t.messagesPerMonth) * 100));
  });

  ngOnInit() {
    this.api.getMyTenant().subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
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
}
