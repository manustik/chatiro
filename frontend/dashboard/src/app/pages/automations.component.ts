import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Zap, Lock, Plus, Trash2, ToggleLeft, ToggleRight, Play } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { TenantService } from '../core/services/tenant.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

const TRIGGER_LABELS: Record<string, string> = {
  NEW_LEAD: 'Nuevo Lead',
  NEW_APPOINTMENT: 'Nueva Cita',
  KEYWORD: 'Palabra clave',
};

const ACTION_LABELS: Record<string, string> = {
  SEND_WHATSAPP: 'Enviar WhatsApp',
  NOTIFY_OWNER: 'Notificar propietario',
};

const TRIGGER_VARIABLES: Record<string, string> = {
  NEW_LEAD: '{{name}}, {{email}}, {{phone}}, {{interest}}',
  NEW_APPOINTMENT: '{{name}}, {{phone}}, {{date}}, {{time}}, {{service}}',
  KEYWORD: '{{message}}',
};

@Component({
  selector: 'app-automations',
  imports: [DatePipe, FormsModule, LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>Automatizaciones</h1>
          <p class="subtitle">Crea flujos automaticos para tu negocio</p>
        </div>
        <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
      </div>

      @if (tenant()) {
        @if (!isEnterprise()) {
          <!-- Plan gate -->
          <div class="glass-card coming-soon">
            <div class="icon-wrapper">
              <lucide-icon [img]="ZapIcon" [size]="48"></lucide-icon>
            </div>
            <h2>Automatizaciones</h2>
            <p class="gate-text">Configura flujos que se ejecutan automaticamente cuando ocurren eventos en tu bot.</p>
            <div class="features">
              <div class="feature-item"><span class="dot"></span>Triggers: nuevo lead, nueva cita, palabra clave</div>
              <div class="feature-item"><span class="dot"></span>Acciones: enviar WhatsApp, notificar propietario</div>
              <div class="feature-item"><span class="dot"></span>Templates con variables dinamicas</div>
            </div>
            <div class="badge">
              <lucide-icon [img]="LockIcon" [size]="14"></lucide-icon>
              Disponible en plan Enterprise
            </div>
          </div>
        } @else {
          <!-- Create form -->
          @if (showForm()) {
            <div class="glass-card form-card">
              <h3>Nueva automatizacion</h3>
              <div class="form-group">
                <label>Nombre</label>
                <input
                  type="text"
                  class="input"
                  placeholder="Ej: Bienvenida a nuevos leads"
                  [(ngModel)]="formName"
                  maxlength="100"
                >
              </div>
              <div class="form-row">
                <div class="form-group form-half">
                  <label>Trigger</label>
                  <select class="input" [(ngModel)]="formTrigger">
                    <option value="NEW_LEAD">Nuevo Lead</option>
                    <option value="NEW_APPOINTMENT">Nueva Cita</option>
                    <option value="KEYWORD">Palabra clave</option>
                  </select>
                </div>
                <div class="form-group form-half">
                  <label>Accion</label>
                  <select class="input" [(ngModel)]="formAction">
                    <option value="SEND_WHATSAPP">Enviar WhatsApp</option>
                    <option value="NOTIFY_OWNER">Notificar propietario</option>
                  </select>
                </div>
              </div>
              @if (formTrigger === 'KEYWORD') {
                <div class="form-group">
                  <label>Palabras clave (separadas por coma)</label>
                  <input
                    type="text"
                    class="input"
                    placeholder="Ej: promo, descuento, oferta"
                    [(ngModel)]="formKeywords"
                  >
                </div>
              }
              <div class="form-group">
                <label>Mensaje</label>
                <textarea
                  class="input textarea"
                  placeholder="Escribe el mensaje automatico..."
                  [(ngModel)]="formMessage"
                  maxlength="4096"
                  rows="3"
                ></textarea>
                <span class="var-hint">Variables: {{ triggerVariables[formTrigger] }}</span>
              </div>
              <div class="form-actions">
                <button class="btn btn-secondary" (click)="cancelForm()">Cancelar</button>
                <button
                  class="btn btn-primary"
                  [disabled]="creating() || !formName.trim() || !formMessage.trim() || (formTrigger === 'KEYWORD' && !formKeywords.trim())"
                  (click)="createAutomation()"
                >
                  {{ creating() ? 'Creando...' : 'Crear' }}
                </button>
              </div>
            </div>
          } @else {
            <button class="btn btn-primary create-btn" (click)="showForm.set(true)">
              <lucide-icon [img]="PlusIcon" [size]="16"></lucide-icon>
              Nueva automatizacion
            </button>
          }

          <!-- Automation list -->
          @if (loading()) {
            <div class="loading-state">
              <div class="loading-spinner"></div>
            </div>
          } @else if (automations().length) {
            <div class="card-list">
              @for (a of automations(); track a.id) {
                <div class="glass-card auto-card">
                  <div class="auto-header">
                    <div class="auto-info">
                      <span class="auto-name">{{ a.name }}</span>
                      <span class="auto-date">{{ a.createdAt | date:'d MMM y' }}</span>
                    </div>
                    <button
                      class="toggle-btn"
                      [class.active]="a.enabled"
                      (click)="toggleEnabled(a)"
                      [title]="a.enabled ? 'Desactivar' : 'Activar'"
                    >
                      <lucide-icon [img]="a.enabled ? ToggleRightIcon : ToggleLeftIcon" [size]="24"></lucide-icon>
                    </button>
                  </div>
                  <div class="auto-badges">
                    <span class="trigger-badge">{{ triggerLabels[a.triggerType] || a.triggerType }}</span>
                    <span class="arrow">→</span>
                    <span class="action-badge">{{ actionLabels[a.actionType] || a.actionType }}</span>
                  </div>
                  @if (a.triggerType === 'KEYWORD' && a.triggerConfig?.keywords?.length) {
                    <div class="keywords">
                      @for (kw of a.triggerConfig.keywords; track kw) {
                        <span class="keyword-tag">{{ kw }}</span>
                      }
                    </div>
                  }
                  @if (a.actionConfig?.message) {
                    <p class="auto-message">{{ a.actionConfig.message }}</p>
                  }
                  <div class="auto-footer">
                    <span class="exec-count">
                      <lucide-icon [img]="PlayIcon" [size]="12"></lucide-icon>
                      {{ a.executionCount }} ejecuciones
                    </span>
                    <button class="btn btn-danger btn-sm" (click)="deleteAutomation(a)">
                      <lucide-icon [img]="TrashIcon" [size]="14"></lucide-icon>
                      Eliminar
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else if (!showForm()) {
            <div class="glass-card empty">
              <lucide-icon [img]="ZapIcon" [size]="32"></lucide-icon>
              <p>No hay automatizaciones todavia. Crea tu primera automatizacion para activar flujos automaticos.</p>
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

    .create-btn { margin-bottom: 20px; }

    .form-card {
      padding: 24px;
      margin-bottom: 20px;
    }

    h3 {
      margin: 0 0 16px;
      font-size: 18px;
      font-weight: 700;
    }

    .form-row {
      display: flex;
      gap: 12px;
    }

    .form-half { flex: 1; }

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

    select.input {
      appearance: none;
      cursor: pointer;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%23888' viewBox='0 0 16 16'%3E%3Cpath d='M8 11L3 6h10z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 12px center;
      padding-right: 32px;
    }

    .textarea { resize: vertical; min-height: 80px; }

    .var-hint {
      display: block;
      margin-top: 6px;
      font-size: 11px;
      color: var(--text-muted);
      font-family: monospace;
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

    .auto-card { padding: 20px 24px; }

    .auto-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .auto-info { flex: 1; min-width: 0; }

    .auto-name {
      display: block;
      font-size: 16px;
      font-weight: 600;
    }

    .auto-date {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .toggle-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 4px;
      color: var(--text-muted);
      transition: color 0.2s;
    }

    .toggle-btn.active { color: var(--success); }

    .auto-badges {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 12px;
    }

    .trigger-badge, .action-badge {
      padding: 4px 12px;
      border-radius: 100px;
      font-size: 12px;
      font-weight: 600;
    }

    .trigger-badge {
      background: rgba(108, 92, 231, 0.12);
      color: var(--accent-light);
    }

    .action-badge {
      background: rgba(0, 210, 160, 0.12);
      color: var(--success);
    }

    .arrow {
      color: var(--text-muted);
      font-size: 14px;
    }

    .keywords {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }

    .keyword-tag {
      padding: 3px 10px;
      border-radius: 100px;
      font-size: 11px;
      font-weight: 600;
      background: rgba(253, 203, 110, 0.12);
      color: var(--warning);
    }

    .auto-message {
      margin: 12px 0 0;
      padding: 10px 12px;
      border-radius: var(--radius-sm, 10px);
      background: rgba(255, 255, 255, 0.03);
      font-size: 13px;
      line-height: 1.5;
      color: var(--text-secondary);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .auto-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border-glass);
    }

    .exec-count {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
      color: var(--text-muted);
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
export class AutomationsComponent {
  private api = inject(ApiService);
  private tenantService = inject(TenantService);

  tenant = signal<any>(null);
  automations = signal<any[]>([]);
  loading = signal(false);
  creating = signal(false);
  showForm = signal(false);

  formName = '';
  formTrigger = 'NEW_LEAD';
  formAction = 'SEND_WHATSAPP';
  formKeywords = '';
  formMessage = '';

  triggerLabels = TRIGGER_LABELS;
  actionLabels = ACTION_LABELS;
  triggerVariables = TRIGGER_VARIABLES;

  ZapIcon = Zap;
  LockIcon = Lock;
  PlusIcon = Plus;
  TrashIcon = Trash2;
  ToggleLeftIcon = ToggleLeft;
  ToggleRightIcon = ToggleRight;
  PlayIcon = Play;

  isEnterprise() {
    // Plan is per account (owner), not per bot — check across all tenants
    return this.tenantService.tenants().some((t: any) => t.plan === 'ENTERPRISE');
  }

  onBotChanged(t: any) {
    this.tenant.set(t);
    if (this.isEnterprise()) {
      this.loadAutomations();
    }
  }

  loadAutomations() {
    const t = this.tenant();
    if (!t) return;
    this.loading.set(true);
    this.api.getAutomations(t.id).subscribe({
      next: (res) => {
        this.automations.set(res.automations);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  createAutomation() {
    const t = this.tenant();
    if (!t || !this.formName.trim() || !this.formMessage.trim()) return;

    const triggerConfig: any = {};
    if (this.formTrigger === 'KEYWORD' && this.formKeywords.trim()) {
      triggerConfig.keywords = this.formKeywords.split(',').map((k) => k.trim()).filter(Boolean);
    }

    this.creating.set(true);
    this.api.createAutomation(t.id, {
      name: this.formName.trim(),
      triggerType: this.formTrigger,
      triggerConfig,
      actionType: this.formAction,
      actionConfig: { message: this.formMessage.trim() },
    }).subscribe({
      next: (res) => {
        this.automations.update((list) => [res.automation, ...list]);
        this.cancelForm();
        this.creating.set(false);
      },
      error: () => this.creating.set(false),
    });
  }

  toggleEnabled(automation: any) {
    const t = this.tenant();
    if (!t) return;
    this.api.updateAutomation(t.id, automation.id, {
      enabled: !automation.enabled,
    }).subscribe({
      next: (res) => {
        this.automations.update((list) =>
          list.map((a) => (a.id === automation.id ? res.automation : a)),
        );
      },
    });
  }

  deleteAutomation(automation: any) {
    const t = this.tenant();
    if (!t) return;
    this.api.deleteAutomation(t.id, automation.id).subscribe({
      next: () => {
        this.automations.update((list) => list.filter((a) => a.id !== automation.id));
      },
    });
  }

  cancelForm() {
    this.showForm.set(false);
    this.formName = '';
    this.formTrigger = 'NEW_LEAD';
    this.formAction = 'SEND_WHATSAPP';
    this.formKeywords = '';
    this.formMessage = '';
  }
}
