import { Component, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  LucideAngularModule,
  BarChart3,
  MessageSquare,
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  Users,
  Wrench,
  Target,
  Lock,
  TrendingUp,
  CheckCircle2,
  Clock,
} from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

@Component({
  selector: 'app-analytics',
  imports: [DatePipe, LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>Analytics</h1>
          <p class="subtitle">Metricas y rendimiento de tu bot</p>
        </div>
        <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
      </div>

      @if (tenant()) {
        @if (isFreeTrial()) {
          <!-- Free trial gate -->
          <div class="glass-card upgrade-gate">
            <div class="gate-icon">
              <lucide-icon [img]="LockIcon" [size]="48"></lucide-icon>
            </div>
            <h2>Analytics no disponible en el plan gratuito</h2>
            <p>Mejora tu plan para acceder a metricas detalladas de rendimiento, graficas de actividad y analisis de herramientas e intenciones.</p>
            <div class="gate-features">
              <div class="gate-feature"><span class="dot"></span>Mensajes por dia con grafica visual</div>
              <div class="gate-feature"><span class="dot"></span>Desglose de mensajes entrantes y salientes</div>
              <div class="gate-feature"><span class="dot"></span>Top herramientas e intenciones detectadas</div>
              <div class="gate-feature"><span class="dot"></span>Respuestas de IA y contactos unicos</div>
            </div>
            <a href="/settings" class="btn-upgrade">
              <lucide-icon [img]="TrendingIcon" [size]="16"></lucide-icon>
              Mejorar plan
            </a>
          </div>
        } @else {
          <!-- Period selector -->
          <div class="period-selector">
            @for (p of periods; track p.value) {
              <button
                class="period-btn"
                [class.active]="selectedDays() === p.value"
                (click)="selectedDays.set(p.value); loadAnalytics()"
              >
                {{ p.label }}
              </button>
            }
          </div>

          @if (loading()) {
            <div class="loading-state">
              <div class="loading-spinner"></div>
            </div>
          } @else {
            <!-- Stats cards -->
            <div class="stats-grid">
              <div class="glass-card stat-card">
                <div class="stat-icon total">
                  <lucide-icon [img]="MessageIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Total mensajes</span>
                <span class="stat-value">{{ data()?.totalMessages?.toLocaleString() || 0 }}</span>
              </div>

              <div class="glass-card stat-card">
                <div class="stat-icon incoming">
                  <lucide-icon [img]="IncomingIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Entrantes</span>
                <span class="stat-value">{{ data()?.incoming?.toLocaleString() || 0 }}</span>
              </div>

              <div class="glass-card stat-card">
                <div class="stat-icon outgoing">
                  <lucide-icon [img]="OutgoingIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Salientes</span>
                <span class="stat-value">{{ data()?.outgoing?.toLocaleString() || 0 }}</span>
              </div>

              <div class="glass-card stat-card">
                <div class="stat-icon ai">
                  <lucide-icon [img]="AiIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Respuestas IA</span>
                <span class="stat-value">{{ data()?.aiResponses?.toLocaleString() || 0 }}</span>
              </div>

              <div class="glass-card stat-card">
                <div class="stat-icon contacts">
                  <lucide-icon [img]="UsersIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Contactos unicos</span>
                <span class="stat-value">{{ data()?.uniqueContacts?.toLocaleString() || 0 }}</span>
              </div>

              <div class="glass-card stat-card">
                <div class="stat-icon resolution">
                  <lucide-icon [img]="CheckCircleIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Tasa resolucion</span>
                <span class="stat-value">{{ data()?.resolutionRate || 0 }}%</span>
              </div>

              <div class="glass-card stat-card">
                <div class="stat-icon response-time">
                  <lucide-icon [img]="ClockIcon" [size]="20"></lucide-icon>
                </div>
                <span class="stat-label">Tiempo respuesta</span>
                <span class="stat-value">{{ data()?.avgResponseTimeSec || 0 }}s</span>
              </div>
            </div>

            <!-- Chart: Messages per day -->
            @if (data()?.messagesPerDay?.length) {
              <div class="glass-card chart-card">
                <h3>Mensajes por dia</h3>
                <div class="chart">
                  <div class="chart-bars">
                    @for (day of visibleDays(); track day.date) {
                      <div class="chart-col" [title]="day.date + ': ' + (day.incoming + day.outgoing) + ' mensajes'">
                        <div class="bar-stack">
                          <div
                            class="bar outgoing"
                            [style.height.px]="barHeight(day.outgoing)"
                          ></div>
                          <div
                            class="bar incoming"
                            [style.height.px]="barHeight(day.incoming)"
                          ></div>
                        </div>
                        @if (showLabel(day.date)) {
                          <span class="chart-label">{{ day.date | date:'d/M' }}</span>
                        }
                      </div>
                    }
                  </div>
                </div>
                <div class="chart-legend">
                  <span class="legend-item"><span class="legend-dot incoming"></span> Entrantes</span>
                  <span class="legend-item"><span class="legend-dot outgoing"></span> Salientes</span>
                </div>
              </div>
            }

            <!-- Bottom section: Tools + Intents -->
            <div class="bottom-grid">
              @if (data()?.topTools?.length) {
                <div class="glass-card list-card">
                  <h3>
                    <lucide-icon [img]="ToolIcon" [size]="18"></lucide-icon>
                    Herramientas mas usadas
                  </h3>
                  <div class="rank-list">
                    @for (tool of data()!.topTools; track tool.name; let i = $index) {
                      <div class="rank-item">
                        <span class="rank-pos">{{ i + 1 }}</span>
                        <span class="rank-name">{{ tool.name }}</span>
                        <span class="rank-count">{{ tool.count }}</span>
                        <div class="rank-bar">
                          <div class="rank-fill tool" [style.width.%]="rankPercent(tool.count, data()!.topTools)"></div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              @if (data()?.topIntents?.length) {
                <div class="glass-card list-card">
                  <h3>
                    <lucide-icon [img]="IntentIcon" [size]="18"></lucide-icon>
                    Intenciones principales
                  </h3>
                  <div class="rank-list">
                    @for (intent of data()!.topIntents; track intent.name; let i = $index) {
                      <div class="rank-item">
                        <span class="rank-pos">{{ i + 1 }}</span>
                        <span class="rank-name">{{ intent.name }}</span>
                        <span class="rank-count">{{ intent.count }}</span>
                        <div class="rank-bar">
                          <div class="rank-fill intent" [style.width.%]="rankPercent(intent.count, data()!.topIntents)"></div>
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }
            </div>

            @if (!data()?.totalMessages) {
              <div class="glass-card empty">
                <lucide-icon [img]="ChartIcon" [size]="32"></lucide-icon>
                <p>No hay datos de analytics todavia. Cuando tu bot empiece a recibir mensajes, las metricas apareceran aqui.</p>
              </div>
            }
          }
        }
      } @else {
        <div class="loading-state">
          <div class="loading-spinner"></div>
        </div>
      }
    </div>
  `,
  styles: `
    .page { width: 100%; }

    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }

    h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { margin: 6px 0 0; color: var(--text-secondary); font-size: 15px; }
    h3 {
      margin: 0 0 20px;
      font-size: 15px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Upgrade gate */
    .upgrade-gate {
      padding: 56px 32px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }

    .gate-icon {
      width: 88px;
      height: 88px;
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-muted);
    }

    .upgrade-gate h2 { margin: 0; font-size: 22px; font-weight: 700; }
    .upgrade-gate p { margin: 0; color: var(--text-secondary); font-size: 14px; max-width: 420px; line-height: 1.6; }

    .gate-features {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
      text-align: left;
    }

    .gate-feature {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      color: var(--text-secondary);
    }

    .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--accent-light);
      flex-shrink: 0;
    }

    .btn-upgrade {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      margin-top: 12px;
      padding: 12px 28px;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      font-family: var(--font);
      font-size: 14px;
      font-weight: 700;
      text-decoration: none;
      transition: all 0.2s ease;

      &:hover {
        background: var(--accent-light);
        transform: translateY(-1px);
      }
    }

    /* Period selector */
    .period-selector {
      display: flex;
      gap: 4px;
      margin-bottom: 24px;
    }

    .period-btn {
      padding: 8px 18px;
      border: 1px solid var(--border-glass);
      border-radius: 100px;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover { border-color: var(--accent); color: var(--text-primary); }
      &.active {
        border-color: var(--accent);
        background: var(--accent-glow);
        color: var(--accent-light);
      }
    }

    /* Stats grid */
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .stat-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .stat-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;

      &.total { background: var(--accent-glow); color: var(--accent-light); }
      &.incoming { background: rgba(0, 210, 160, 0.12); color: var(--success); }
      &.outgoing { background: rgba(108, 92, 231, 0.12); color: var(--accent-light); }
      &.ai { background: rgba(253, 203, 110, 0.12); color: var(--warning); }
      &.contacts { background: rgba(116, 185, 255, 0.12); color: #74b9ff; }
      &.resolution { background: rgba(0, 210, 160, 0.12); color: var(--success); }
      &.response-time { background: rgba(253, 203, 110, 0.12); color: var(--warning); }
    }

    .stat-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--text-muted);
    }

    .stat-value {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.5px;
    }

    /* Chart */
    .chart-card {
      padding: 24px;
      margin-bottom: 24px;
    }

    .chart {
      overflow-x: auto;
    }

    .chart-bars {
      display: flex;
      align-items: flex-end;
      gap: 3px;
      height: 160px;
      min-width: fit-content;
    }

    .chart-col {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
      min-width: 12px;
      max-width: 28px;
    }

    .bar-stack {
      display: flex;
      flex-direction: column;
      width: 100%;
      border-radius: 3px 3px 0 0;
      overflow: hidden;
    }

    .bar {
      width: 100%;
      min-height: 0;
      transition: height 0.3s ease;

      &.incoming { background: var(--success); }
      &.outgoing { background: var(--accent-light); opacity: 0.7; }
    }

    .chart-label {
      font-size: 10px;
      color: var(--text-muted);
      margin-top: 6px;
      white-space: nowrap;
    }

    .chart-legend {
      display: flex;
      gap: 20px;
      margin-top: 16px;
      justify-content: center;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--text-secondary);
    }

    .legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;

      &.incoming { background: var(--success); }
      &.outgoing { background: var(--accent-light); opacity: 0.7; }
    }

    /* Bottom grid: tools + intents */
    .bottom-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
      margin-bottom: 24px;
    }

    @media (max-width: 800px) {
      .bottom-grid { grid-template-columns: 1fr; }
    }

    .list-card { padding: 24px; }

    .rank-list {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .rank-item {
      display: grid;
      grid-template-columns: 24px 1fr auto;
      gap: 10px;
      align-items: center;
    }

    .rank-pos {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      color: var(--text-muted);
    }

    .rank-name {
      font-size: 14px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .rank-count {
      font-size: 13px;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .rank-bar {
      grid-column: 1 / -1;
      height: 4px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.06);
      overflow: hidden;
    }

    .rank-fill {
      height: 100%;
      border-radius: 2px;
      transition: width 0.4s ease;

      &.tool { background: var(--accent-light); }
      &.intent { background: var(--success); }
    }

    /* Empty + loading */
    .empty {
      padding: 48px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      color: var(--text-muted);

      p { margin: 0; max-width: 360px; font-size: 14px; line-height: 1.6; }
    }

    .loading-state {
      display: flex;
      justify-content: center;
      padding: 48px;
    }

    .loading-spinner {
      width: 36px; height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class AnalyticsComponent {
  private api = inject(ApiService);

  tenant = signal<any>(null);
  loading = signal(false);
  selectedDays = signal(30);
  data = signal<any>(null);

  isFreeTrial = computed(() => this.tenant()?.plan === 'FREE_TRIAL');

  maxMessages = computed(() => {
    const days = this.data()?.messagesPerDay;
    if (!days?.length) return 1;
    return Math.max(1, ...days.map((d: any) => d.incoming + d.outgoing));
  });

  visibleDays = computed(() => this.data()?.messagesPerDay || []);

  ChartIcon = BarChart3;
  MessageIcon = MessageSquare;
  IncomingIcon = ArrowDownLeft;
  OutgoingIcon = ArrowUpRight;
  AiIcon = Sparkles;
  UsersIcon = Users;
  ToolIcon = Wrench;
  IntentIcon = Target;
  LockIcon = Lock;
  TrendingIcon = TrendingUp;
  CheckCircleIcon = CheckCircle2;
  ClockIcon = Clock;

  periods = [
    { value: 7, label: '7 dias' },
    { value: 30, label: '30 dias' },
    { value: 90, label: '90 dias' },
  ];

  onBotChanged(t: any) {
    this.tenant.set(t);
    if (t?.plan !== 'FREE_TRIAL') {
      this.loadAnalytics();
    }
  }

  loadAnalytics() {
    const t = this.tenant();
    if (!t) return;
    this.loading.set(true);
    this.api.getAnalytics(t.id, this.selectedDays()).subscribe({
      next: (res) => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  barHeight(count: number): number {
    if (!count) return 0;
    return Math.max(2, (count / this.maxMessages()) * 140);
  }

  showLabel(date: string): boolean {
    const days = this.visibleDays();
    if (days.length <= 14) return true;
    const idx = days.findIndex((d: any) => d.date === date);
    const step = Math.ceil(days.length / 10);
    return idx % step === 0;
  }

  rankPercent(count: number, list: { count: number }[]): number {
    const max = list[0]?.count || 1;
    return Math.round((count / max) * 100);
  }
}
