import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { LucideAngularModule, Building2, CreditCard, User, Lock, LogOut, Trash2, Check, ExternalLink } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { AuthService } from '../core/services/auth.service';
import { TenantService } from '../core/services/tenant.service';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, MatSnackBarModule, LucideAngularModule],
  template: `
    <div class="page">
      <h1>Ajustes</h1>
      <p class="subtitle">Configura tu cuenta y negocio</p>

      @if (tenant()) {
        <!-- Perfil del negocio -->
        <section class="section">
          <div class="section-header">
            <div class="section-icon">
              <lucide-icon [img]="BuildingIcon" [size]="20"></lucide-icon>
            </div>
            <div>
              <h2>Perfil del negocio</h2>
              <p class="section-desc">Informacion basica de tu empresa</p>
            </div>
          </div>
          <div class="glass-card">
            <div class="form-row">
              <div class="form-group">
                <label>Nombre del negocio</label>
                <input type="text" class="input" [value]="tenant().name" disabled>
                <span class="hint">No se puede cambiar por ahora</span>
              </div>
              <div class="form-group">
                <label>Slug</label>
                <input type="text" class="input" [value]="tenant().slug" disabled>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Idioma del bot</label>
                <div class="language-row">
                  <select class="input select" [(ngModel)]="selectedLanguage">
                    <option value="es">Espanol</option>
                    <option value="en">English</option>
                    <option value="fr">Francais</option>
                    <option value="pt">Portugues</option>
                    <option value="de">Deutsch</option>
                    <option value="it">Italiano</option>
                  </select>
                  @if (selectedLanguage !== tenant().language) {
                    <button class="btn-save-lang" (click)="saveLanguage()">
                      <lucide-icon [img]="CheckIcon" [size]="16"></lucide-icon>
                      Guardar
                    </button>
                  }
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- Plan y uso -->
        <section class="section">
          <div class="section-header">
            <div class="section-icon plan">
              <lucide-icon [img]="CreditCardIcon" [size]="20"></lucide-icon>
            </div>
            <div>
              <h2>Plan y uso</h2>
              <p class="section-desc">Tu plan actual y consumo de mensajes</p>
            </div>
          </div>
          <div class="glass-card">
            <div class="plan-info">
              <div class="plan-badge" [class]="planClass()">
                {{ planLabel() }}
              </div>
              <div class="plan-detail">
                <span class="plan-label">Estado</span>
                <span class="plan-value" [class.active]="tenant().status === 'ACTIVE'">
                  {{ tenant().status === 'ACTIVE' ? 'Activo' : tenant().status }}
                </span>
              </div>
            </div>
            <div class="usage-section">
              <div class="usage-header">
                <span>Mensajes este mes</span>
                <span class="usage-count">{{ totalMessagesUsed() }} / {{ tenant().messagesPerMonth }}</span>
              </div>
              <div class="usage-bar">
                <div class="usage-fill" [style.width.%]="usagePercent()" [class.warning]="usagePercent() > 80" [class.danger]="usagePercent() > 95"></div>
              </div>
              <span class="hint">{{ remainingMessages() }} mensajes restantes</span>
            </div>
            @if (billingLoading()) {
              <div class="billing-loading">Cargando billing...</div>
            } @else if (!billingStatus()?.configured) {
              <div class="coming-soon-inline">
                <lucide-icon [img]="LockIcon" [size]="14"></lucide-icon>
                Billing no configurado (modo desarrollo)
              </div>
            } @else if (tenant().plan === 'FREE_TRIAL') {
              <div class="plan-cards">
                @for (p of plans; track p.id) {
                  <div class="plan-card">
                    <h4>{{ p.name }}</h4>
                    <span class="plan-price">{{ p.price }}</span>
                    <ul class="plan-features">
                      @for (f of p.features; track f) {
                        <li>{{ f }}</li>
                      }
                    </ul>
                    @if (p.id === 'ENTERPRISE') {
                      <a href="mailto:soporte&#64;chatiro.com" class="btn-plan">Contactar</a>
                    } @else {
                      <button class="btn-plan" (click)="selectPlan(p.id)" [disabled]="checkingOut()">
                        @if (checkingOut()) { Procesando... } @else { Seleccionar }
                      </button>
                    }
                  </div>
                }
              </div>
            } @else {
              <button class="btn-secondary" (click)="openPortal()" [disabled]="checkingOut()">
                <lucide-icon [img]="ExternalLinkIcon" [size]="16"></lucide-icon>
                @if (checkingOut()) { Abriendo... } @else { Gestionar suscripcion }
              </button>
            }
          </div>
        </section>

        <!-- Cuenta -->
        <section class="section">
          <div class="section-header">
            <div class="section-icon account">
              <lucide-icon [img]="UserIcon" [size]="20"></lucide-icon>
            </div>
            <div>
              <h2>Cuenta</h2>
              <p class="section-desc">Tu cuenta de usuario</p>
            </div>
          </div>
          <div class="glass-card">
            <div class="form-group">
              <label>Email</label>
              <input type="text" class="input" [value]="tenant().ownerEmail || auth.user()?.email || ''" disabled>
            </div>
            <div class="account-actions">
              <button class="btn-secondary" (click)="auth.signOut()">
                <lucide-icon [img]="LogOutIcon" [size]="16"></lucide-icon>
                Cerrar sesion
              </button>
            </div>
          </div>
        </section>

        <!-- Zona de peligro -->
        <section class="section">
          <div class="glass-card danger-zone">
            <div class="danger-header">
              <lucide-icon [img]="TrashIcon" [size]="18"></lucide-icon>
              <h3>Zona de peligro</h3>
            </div>
            <p class="danger-desc">Eliminar tu cuenta borrara todos tus datos, conversaciones y configuracion del bot de forma permanente.</p>
            @if (!confirmDelete()) {
              <button class="btn-danger" (click)="confirmDelete.set(true)">
                <lucide-icon [img]="TrashIcon" [size]="16"></lucide-icon>
                Eliminar cuenta
              </button>
            } @else {
              <div class="confirm-delete">
                <p class="confirm-text">Escribe <strong>{{ tenant().slug }}</strong> para confirmar:</p>
                <input type="text" class="input delete-input" [(ngModel)]="deleteConfirmText" placeholder="Escribe el slug aqui">
                <div class="confirm-actions">
                  <button class="btn-secondary" (click)="confirmDelete.set(false); deleteConfirmText = ''">Cancelar</button>
                  <button class="btn-danger"
                    [disabled]="deleteConfirmText !== tenant().slug || deleting()"
                    (click)="onDeleteAccount()">
                    @if (deleting()) { Eliminando... } @else { Confirmar eliminacion }
                  </button>
                </div>
              </div>
            }
          </div>
        </section>
      } @else {
        <div class="loading-state">
          <div class="loading-spinner"></div>
          <p>Cargando...</p>
        </div>
      }
    </div>
  `,
  styles: `
    .page { max-width: 680px; }

    h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { margin: 6px 0 32px; color: var(--text-secondary); font-size: 15px; }

    .section { margin-bottom: 32px; }

    .section-header {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 16px;
    }

    .section-icon {
      width: 40px; height: 40px;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      background: var(--accent-glow);
      color: var(--accent-light);
    }
    .section-icon.plan { background: rgba(0, 210, 160, 0.12); color: var(--success); }
    .section-icon.account { background: rgba(253, 203, 110, 0.12); color: var(--warning); }

    h2 { margin: 0; font-size: 17px; font-weight: 700; }
    .section-desc { margin: 2px 0 0; font-size: 13px; color: var(--text-muted); }

    .glass-card { padding: 24px; }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }

    .form-group { margin-bottom: 18px; }

    label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .input {
      width: 100%;
      padding: 10px 14px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.03);
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      transition: all 0.2s ease;
      box-sizing: border-box;
      outline: none;

      &:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-glow);
      }

      &::placeholder { color: var(--text-muted); }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .hint { display: block; font-size: 12px; color: var(--text-muted); margin-top: 4px; }

    .select {
      appearance: none;
      cursor: pointer;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23666' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 12px center;
      padding-right: 32px;
    }

    .language-row {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    .btn-save-lang {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 10px 16px;
      border: none;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      font-family: var(--font);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
      white-space: nowrap;

      &:hover { opacity: 0.85; }
    }

    .confirm-delete {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .confirm-text { font-size: 13px; color: var(--text-secondary); margin: 0; }
    .confirm-text strong { color: var(--danger); }
    .delete-input { max-width: 300px; }
    .confirm-actions { display: flex; gap: 10px; }

    /* Plan section */
    .plan-info {
      display: flex;
      align-items: center;
      gap: 24px;
      margin-bottom: 20px;
    }

    .plan-badge {
      padding: 6px 16px;
      border-radius: 100px;
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .plan-badge.free { background: rgba(108, 92, 231, 0.15); color: var(--accent-light); border: 1px solid rgba(108, 92, 231, 0.25); }
    .plan-badge.starter { background: rgba(0, 210, 160, 0.15); color: var(--success); border: 1px solid rgba(0, 210, 160, 0.25); }
    .plan-badge.pro { background: rgba(253, 203, 110, 0.15); color: var(--warning); border: 1px solid rgba(253, 203, 110, 0.25); }
    .plan-badge.enterprise { background: rgba(255, 107, 107, 0.15); color: var(--danger); border: 1px solid rgba(255, 107, 107, 0.25); }

    .plan-detail { display: flex; flex-direction: column; gap: 2px; }
    .plan-label { font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.3px; }
    .plan-value { font-size: 14px; font-weight: 600; }
    .plan-value.active { color: var(--success); }

    .usage-section { margin-bottom: 16px; }
    .usage-header { display: flex; justify-content: space-between; font-size: 13px; color: var(--text-secondary); margin-bottom: 8px; }
    .usage-count { font-weight: 600; color: var(--text-primary); }

    .usage-bar {
      height: 8px;
      background: rgba(255, 255, 255, 0.06);
      border-radius: 100px;
      overflow: hidden;
    }
    .usage-fill {
      height: 100%;
      background: var(--accent);
      border-radius: 100px;
      transition: width 0.6s ease;
    }
    .usage-fill.warning { background: var(--warning); }
    .usage-fill.danger { background: var(--danger); }

    .billing-loading {
      padding: 10px 16px;
      color: var(--text-muted);
      font-size: 13px;
    }

    .plan-cards {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
    }

    @media (max-width: 600px) {
      .plan-cards { grid-template-columns: 1fr; }
    }

    .plan-card {
      padding: 20px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.02);
      display: flex;
      flex-direction: column;
      gap: 8px;

      h4 { margin: 0; font-size: 15px; font-weight: 700; }
    }

    .plan-price {
      font-size: 22px;
      font-weight: 800;
      color: var(--accent-light);
      letter-spacing: -0.5px;
    }

    .plan-features {
      margin: 4px 0 12px;
      padding-left: 16px;
      font-size: 12px;
      color: var(--text-secondary);
      line-height: 1.8;
      flex: 1;
    }

    .btn-plan {
      display: block;
      width: 100%;
      padding: 10px;
      border: 1px solid var(--accent);
      border-radius: var(--radius-sm);
      background: var(--accent-glow);
      color: var(--accent-light);
      font-family: var(--font);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-align: center;
      text-decoration: none;
      transition: all 0.2s ease;

      &:hover:not(:disabled) { background: var(--accent); color: white; }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }

    .coming-soon-inline {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.03);
      border: 1px dashed var(--border-glass);
      color: var(--text-muted);
      font-size: 13px;
    }

    /* Account section */
    .account-actions { display: flex; gap: 12px; margin-top: 4px; }

    .btn-secondary {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 20px; border: 1px solid var(--border-glass); border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.04); color: var(--text-secondary);
      font-family: var(--font); font-size: 14px; font-weight: 500;
      cursor: pointer; transition: all 0.2s ease;

      &:hover { color: var(--text-primary); background: rgba(255, 255, 255, 0.08); }
    }

    /* Danger zone */
    .danger-zone {
      border: 1px solid rgba(255, 107, 107, 0.2) !important;
      background: rgba(255, 107, 107, 0.03) !important;
    }
    .danger-header {
      display: flex; align-items: center; gap: 10px; color: var(--danger); margin-bottom: 8px;
    }
    .danger-header h3 { margin: 0; font-size: 15px; font-weight: 700; }
    .danger-desc { font-size: 13px; color: var(--text-muted); line-height: 1.6; margin: 0 0 16px; }

    .btn-danger {
      display: flex; align-items: center; gap: 8px;
      padding: 10px 20px; border: 1px solid rgba(255, 107, 107, 0.3); border-radius: var(--radius-sm);
      background: rgba(255, 107, 107, 0.08); color: var(--danger);
      font-family: var(--font); font-size: 13px; font-weight: 600;
      cursor: pointer; transition: all 0.2s ease;

      &:hover:not(:disabled) { background: rgba(255, 107, 107, 0.15); }
      &:disabled { opacity: 0.5; cursor: not-allowed; }
    }

    .loading-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      height: 200px; gap: 16px; color: var(--text-secondary);
    }

    .loading-spinner {
      width: 36px; height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    @media (max-width: 600px) {
      .form-row { grid-template-columns: 1fr; }
      .plan-info { flex-direction: column; align-items: flex-start; gap: 12px; }
    }
  `,
})
export class SettingsComponent implements OnInit {
  private api = inject(ApiService);
  private snack = inject(MatSnackBar);
  private tenantService = inject(TenantService);
  auth = inject(AuthService);

  tenant = signal<any>(null);
  tenants = signal<any[]>([]);
  confirmDelete = signal(false);
  deleting = signal(false);
  selectedLanguage = 'es';
  deleteConfirmText = '';

  BuildingIcon = Building2;
  CreditCardIcon = CreditCard;
  UserIcon = User;
  LockIcon = Lock;
  LogOutIcon = LogOut;
  TrashIcon = Trash2;
  CheckIcon = Check;
  ExternalLinkIcon = ExternalLink;

  billingStatus = signal<any>(null);
  billingLoading = signal(false);
  checkingOut = signal(false);

  plans = [
    {
      id: 'STARTER',
      name: 'Starter',
      price: '$29/mes',
      features: ['3 chatbots', '1,000 mensajes/mes', '10 documentos', 'Soporte email'],
    },
    {
      id: 'PROFESSIONAL',
      name: 'Professional',
      price: '$79/mes',
      features: ['10 chatbots', '5,000 mensajes/mes', '50 documentos', 'Inbox + Analytics avanzado'],
    },
    {
      id: 'ENTERPRISE',
      name: 'Enterprise',
      price: 'Custom',
      features: ['50 chatbots', '25,000 mensajes/mes', 'Documentos ilimitados', 'Soporte dedicado'],
    },
  ];

  planClass = () => {
    const plan = this.tenant()?.plan;
    if (plan === 'FREE_TRIAL') return 'free';
    if (plan === 'STARTER') return 'starter';
    if (plan === 'PROFESSIONAL') return 'pro';
    if (plan === 'ENTERPRISE') return 'enterprise';
    return 'free';
  };

  planLabel = () => {
    const plan = this.tenant()?.plan;
    if (plan === 'FREE_TRIAL') return 'Free Trial';
    if (plan === 'STARTER') return 'Starter';
    if (plan === 'PROFESSIONAL') return 'Professional';
    if (plan === 'ENTERPRISE') return 'Enterprise';
    return plan || 'Free';
  };

  totalMessagesUsed = () =>
    this.tenants().reduce((sum, t) => sum + (t.messagesUsed || 0), 0);

  usagePercent = () => {
    const t = this.tenant();
    if (!t || !t.messagesPerMonth) return 0;
    return Math.min((this.totalMessagesUsed() / t.messagesPerMonth) * 100, 100);
  };

  remainingMessages = () => {
    const t = this.tenant();
    if (!t) return 0;
    return Math.max(t.messagesPerMonth - this.totalMessagesUsed(), 0);
  };

  ngOnInit() {
    this.api.getMyTenant().subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        this.tenants.set(res.tenants || []);
        this.selectedLanguage = res.tenant?.language || 'es';
        if (res.tenant) this.loadBillingStatus(res.tenant.id);
      },
    });
  }

  private loadBillingStatus(tenantId: string) {
    this.billingLoading.set(true);
    this.api.getBillingStatus(tenantId).subscribe({
      next: (res) => {
        this.billingStatus.set(res);
        this.billingLoading.set(false);
      },
      error: () => this.billingLoading.set(false),
    });
  }

  selectPlan(plan: string) {
    const t = this.tenant();
    if (!t) return;
    this.checkingOut.set(true);
    this.api.createCheckoutSession(t.id, plan).subscribe({
      next: (res) => {
        this.checkingOut.set(false);
        if (res.url) window.location.href = res.url;
      },
      error: () => {
        this.checkingOut.set(false);
        this.snack.open('Error al crear sesion de pago', '', { duration: 3000 });
      },
    });
  }

  openPortal() {
    const t = this.tenant();
    if (!t) return;
    this.checkingOut.set(true);
    this.api.createPortalSession(t.id).subscribe({
      next: (res) => {
        this.checkingOut.set(false);
        if (res.url) window.location.href = res.url;
      },
      error: () => {
        this.checkingOut.set(false);
        this.snack.open('Error al abrir portal', '', { duration: 3000 });
      },
    });
  }

  saveLanguage() {
    const t = this.tenant();
    if (!t) return;
    this.api.updateTenantConfig(t.id, { language: this.selectedLanguage }).subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        this.snack.open('Idioma actualizado', '', { duration: 2000 });
      },
    });
  }

  onDeleteAccount() {
    const t = this.tenant();
    if (!t || this.deleteConfirmText !== t.slug) return;
    this.deleting.set(true);
    this.api.deleteTenant(t.id).subscribe({
      next: () => {
        this.tenantService.invalidate();
        this.snack.open('Cuenta eliminada', '', { duration: 2000 });
        this.auth.signOut();
      },
      error: () => {
        this.deleting.set(false);
        this.snack.open('Error al eliminar la cuenta', '', { duration: 3000 });
      },
    });
  }
}
