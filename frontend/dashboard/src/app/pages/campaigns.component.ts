import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Megaphone, Lock, Plus, Send, Trash2, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

@Component({
  selector: 'app-campaigns',
  imports: [DatePipe, FormsModule, LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>Campanas</h1>
          <p class="subtitle">Envia mensajes masivos a tus contactos</p>
        </div>
        <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
      </div>

      @if (tenant()) {
        @if (!isProfessional()) {
          <!-- Plan gate -->
          <div class="glass-card coming-soon">
            <div class="icon-wrapper">
              <lucide-icon [img]="MegaphoneIcon" [size]="48"></lucide-icon>
            </div>
            <h2>Campanas</h2>
            <p class="gate-text">Crea y programa campanas de WhatsApp para comunicarte con tus clientes de forma masiva.</p>
            <div class="features">
              <div class="feature-item"><span class="dot"></span>Envio masivo a contactos</div>
              <div class="feature-item"><span class="dot"></span>Seguimiento de envios</div>
              <div class="feature-item"><span class="dot"></span>Metricas de campanas</div>
            </div>
            <div class="badge">
              <lucide-icon [img]="LockIcon" [size]="14"></lucide-icon>
              Disponible en plan Professional
            </div>
          </div>
        } @else {
          <!-- Create form -->
          @if (showForm()) {
            <div class="glass-card form-card">
              <h3>Nueva campana</h3>
              <div class="form-group">
                <label>Nombre</label>
                <input
                  type="text"
                  class="input"
                  placeholder="Ej: Promo verano"
                  [(ngModel)]="formName"
                  maxlength="100"
                >
              </div>
              <div class="form-group">
                <label>Mensaje</label>
                <textarea
                  class="input textarea"
                  placeholder="Escribe el mensaje que se enviara a todos tus contactos..."
                  [(ngModel)]="formMessage"
                  maxlength="4096"
                  rows="4"
                ></textarea>
                <span class="char-count">{{ formMessage.length }}/4096</span>
              </div>
              <div class="form-actions">
                <button class="btn btn-secondary" (click)="showForm.set(false)">Cancelar</button>
                <button
                  class="btn btn-primary"
                  [disabled]="creating() || !formName.trim() || !formMessage.trim()"
                  (click)="createCampaign()"
                >
                  {{ creating() ? 'Creando...' : 'Crear borrador' }}
                </button>
              </div>
            </div>
          } @else {
            <button class="btn btn-primary create-btn" (click)="showForm.set(true)">
              <lucide-icon [img]="PlusIcon" [size]="16"></lucide-icon>
              Nueva campana
            </button>
          }

          <!-- Campaign list -->
          @if (loading()) {
            <div class="loading-state">
              <div class="loading-spinner"></div>
            </div>
          } @else if (campaigns().length) {
            <div class="card-list">
              @for (c of campaigns(); track c.id) {
                <div class="glass-card campaign-card">
                  <div class="campaign-header">
                    <div class="campaign-info">
                      <span class="campaign-name">{{ c.name }}</span>
                      <span class="campaign-date">{{ c.createdAt | date:'d MMM y, HH:mm' }}</span>
                    </div>
                    <span class="status-badge" [class]="'status-' + c.status.toLowerCase()">
                      @switch (c.status) {
                        @case ('DRAFT') {
                          <lucide-icon [img]="ClockIcon" [size]="12"></lucide-icon>
                          Borrador
                        }
                        @case ('SENDING') {
                          <lucide-icon [img]="RefreshIcon" [size]="12"></lucide-icon>
                          Enviando
                        }
                        @case ('SENT') {
                          <lucide-icon [img]="CheckIcon" [size]="12"></lucide-icon>
                          Enviada
                        }
                        @case ('FAILED') {
                          <lucide-icon [img]="XIcon" [size]="12"></lucide-icon>
                          Fallida
                        }
                      }
                    </span>
                  </div>
                  <p class="campaign-message">{{ c.message }}</p>
                  @if (c.status !== 'DRAFT') {
                    <div class="campaign-stats">
                      <span class="stat">
                        <lucide-icon [img]="SendIcon" [size]="14"></lucide-icon>
                        {{ c.sentCount }} enviados
                      </span>
                      @if (c.failedCount > 0) {
                        <span class="stat stat-error">
                          <lucide-icon [img]="XIcon" [size]="14"></lucide-icon>
                          {{ c.failedCount }} fallidos
                        </span>
                      }
                      <span class="stat">{{ c.recipientCount }} destinatarios</span>
                    </div>
                  }
                  @if (c.status === 'DRAFT') {
                    <div class="campaign-actions">
                      <button
                        class="btn btn-primary btn-sm"
                        [disabled]="sending() === c.id"
                        (click)="sendCampaign(c)"
                      >
                        <lucide-icon [img]="SendIcon" [size]="14"></lucide-icon>
                        {{ sending() === c.id ? 'Enviando...' : 'Enviar' }}
                      </button>
                      <button class="btn btn-danger btn-sm" (click)="deleteCampaign(c)">
                        <lucide-icon [img]="TrashIcon" [size]="14"></lucide-icon>
                        Eliminar
                      </button>
                    </div>
                  }
                  @if (c.status === 'SENDING') {
                    <div class="campaign-actions">
                      <button class="btn btn-secondary btn-sm" (click)="refreshCampaign(c)">
                        <lucide-icon [img]="RefreshIcon" [size]="14"></lucide-icon>
                        Actualizar
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          } @else if (!showForm()) {
            <div class="glass-card empty">
              <lucide-icon [img]="MegaphoneIcon" [size]="32"></lucide-icon>
              <p>No hay campanas todavia. Crea tu primera campana para enviar mensajes a tus contactos.</p>
            </div>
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
    .page { width: 100%; max-width: 700px; }

    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }

    h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { margin: 6px 0 0; color: var(--text-secondary); font-size: 15px; }

    .coming-soon {
      padding: 48px 32px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
    }

    .icon-wrapper {
      width: 88px;
      height: 88px;
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--accent-glow);
      color: var(--accent-light);
    }

    h2 { margin: 0; font-size: 22px; font-weight: 700; }

    .gate-text {
      color: var(--text-secondary);
      font-size: 14px;
      max-width: 360px;
      line-height: 1.6;
      margin: 0;
    }

    .features {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
      text-align: left;
    }

    .feature-item {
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

    .badge {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: 100px;
      background: rgba(253, 203, 110, 0.1);
      border: 1px solid rgba(253, 203, 110, 0.2);
      color: var(--warning);
      font-size: 12px;
      font-weight: 600;
      margin-top: 8px;
    }

    .create-btn {
      margin-bottom: 20px;
    }

    .form-card {
      padding: 24px;
      margin-bottom: 20px;
    }

    h3 {
      margin: 0 0 16px;
      font-size: 18px;
      font-weight: 700;
    }

    .form-group {
      margin-bottom: 16px;
      position: relative;
    }

    .form-group label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: 6px;
    }

    .input {
      width: 100%;
      padding: 10px 14px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm, 10px);
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s;
      box-sizing: border-box;
    }

    .input:focus { border-color: var(--accent); }
    .input::placeholder { color: var(--text-muted); }

    .textarea { resize: vertical; min-height: 100px; }

    .char-count {
      position: absolute;
      right: 8px;
      bottom: 8px;
      font-size: 11px;
      color: var(--text-muted);
    }

    .form-actions {
      display: flex;
      gap: 8px;
      justify-content: flex-end;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 20px;
      border: none;
      border-radius: var(--radius-sm, 10px);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-primary {
      background: var(--accent);
      color: white;
    }

    .btn-primary:not(:disabled):hover { opacity: 0.85; }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-secondary);
      border: 1px solid var(--border-glass);
    }

    .btn-secondary:hover { background: rgba(255, 255, 255, 0.1); }

    .btn-danger {
      background: rgba(255, 107, 107, 0.1);
      color: var(--danger);
      border: 1px solid rgba(255, 107, 107, 0.2);
    }

    .btn-danger:hover { background: rgba(255, 107, 107, 0.18); }

    .btn-sm { padding: 7px 14px; font-size: 13px; }

    .card-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .campaign-card { padding: 20px 24px; }

    .campaign-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .campaign-info { flex: 1; min-width: 0; }

    .campaign-name {
      display: block;
      font-size: 16px;
      font-weight: 600;
    }

    .campaign-date {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 12px;
      border-radius: 100px;
      font-size: 12px;
      font-weight: 600;
      flex-shrink: 0;
    }

    .status-draft {
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-secondary);
    }

    .status-sending {
      background: rgba(253, 203, 110, 0.12);
      color: var(--warning);
    }

    .status-sent {
      background: rgba(0, 210, 160, 0.12);
      color: var(--success);
    }

    .status-failed {
      background: rgba(255, 107, 107, 0.12);
      color: var(--danger);
    }

    .campaign-message {
      margin: 14px 0;
      padding: 12px;
      border-radius: var(--radius-sm, 10px);
      background: rgba(255, 255, 255, 0.03);
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-secondary);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .campaign-stats {
      display: flex;
      gap: 16px;
      padding-top: 12px;
      border-top: 1px solid var(--border-glass);
    }

    .stat {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      color: var(--text-muted);
    }

    .stat-error { color: var(--danger); }

    .campaign-actions {
      display: flex;
      gap: 8px;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border-glass);
    }

    .empty {
      padding: 48px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      color: var(--text-muted);
    }

    .empty p {
      margin: 0;
      max-width: 360px;
      font-size: 14px;
      line-height: 1.6;
    }

    .loading-state {
      display: flex;
      justify-content: center;
      padding: 48px;
    }

    .loading-spinner {
      width: 36px;
      height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class CampaignsComponent {
  private api = inject(ApiService);

  tenant = signal<any>(null);
  campaigns = signal<any[]>([]);
  loading = signal(false);
  creating = signal(false);
  sending = signal<string | null>(null);
  showForm = signal(false);

  formName = '';
  formMessage = '';

  MegaphoneIcon = Megaphone;
  LockIcon = Lock;
  PlusIcon = Plus;
  SendIcon = Send;
  TrashIcon = Trash2;
  RefreshIcon = RefreshCw;
  CheckIcon = CheckCircle;
  XIcon = XCircle;
  ClockIcon = Clock;

  isProfessional() {
    const plan = this.tenant()?.plan;
    return plan === 'PROFESSIONAL' || plan === 'ENTERPRISE';
  }

  onBotChanged(t: any) {
    this.tenant.set(t);
    if (this.isProfessional()) {
      this.loadCampaigns();
    }
  }

  loadCampaigns() {
    const t = this.tenant();
    if (!t) return;
    this.loading.set(true);
    this.api.getCampaigns(t.id).subscribe({
      next: (res) => {
        this.campaigns.set(res.campaigns);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  createCampaign() {
    const t = this.tenant();
    if (!t || !this.formName.trim() || !this.formMessage.trim()) return;
    this.creating.set(true);
    this.api.createCampaign(t.id, {
      name: this.formName.trim(),
      message: this.formMessage.trim(),
    }).subscribe({
      next: (res) => {
        this.campaigns.update((list) => [res.campaign, ...list]);
        this.formName = '';
        this.formMessage = '';
        this.showForm.set(false);
        this.creating.set(false);
      },
      error: () => this.creating.set(false),
    });
  }

  sendCampaign(campaign: any) {
    const t = this.tenant();
    if (!t) return;
    this.sending.set(campaign.id);
    this.api.sendCampaign(t.id, campaign.id).subscribe({
      next: (res) => {
        this.campaigns.update((list) =>
          list.map((c) => (c.id === campaign.id ? res.campaign : c)),
        );
        this.sending.set(null);
        // Poll for completion
        this.pollCampaign(campaign.id);
      },
      error: () => this.sending.set(null),
    });
  }

  private pollCampaign(campaignId: string) {
    const t = this.tenant();
    if (!t) return;
    const interval = setInterval(() => {
      this.api.getCampaignDetail(t.id, campaignId).subscribe({
        next: (res) => {
          this.campaigns.update((list) =>
            list.map((c) => (c.id === campaignId ? res.campaign : c)),
          );
          if (res.campaign.status !== 'SENDING') {
            clearInterval(interval);
          }
        },
        error: () => clearInterval(interval),
      });
    }, 3000);
  }

  deleteCampaign(campaign: any) {
    const t = this.tenant();
    if (!t) return;
    this.api.deleteCampaign(t.id, campaign.id).subscribe({
      next: () => {
        this.campaigns.update((list) => list.filter((c) => c.id !== campaign.id));
      },
    });
  }

  refreshCampaign(campaign: any) {
    const t = this.tenant();
    if (!t) return;
    this.api.getCampaignDetail(t.id, campaign.id).subscribe({
      next: (res) => {
        this.campaigns.update((list) =>
          list.map((c) => (c.id === campaign.id ? res.campaign : c)),
        );
      },
    });
  }
}
