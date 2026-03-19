import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Sparkles, Building2, Loader2, Check, X, ArrowRight } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { TenantService } from '../core/services/tenant.service';

@Component({
  selector: 'app-onboarding',
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="onboarding-page">
      <div class="onboarding-card glass-card">
        <div class="card-header">
          <div class="logo">
            <lucide-icon [img]="SparklesIcon" [size]="28"></lucide-icon>
          </div>
          <h1>Crea tu primer bot</h1>
          <p>Dale un nombre a tu negocio y empieza a automatizar</p>
        </div>

        @if (error()) {
          <div class="alert error">
            <lucide-icon [img]="ErrorIcon" [size]="16"></lucide-icon>
            {{ error() }}
          </div>
        }

        <form (ngSubmit)="finish()" class="form">
          <div class="field">
            <label for="name">Nombre del negocio</label>
            <div class="input-wrapper">
              <lucide-icon [img]="BuildingIcon" [size]="18" class="input-icon"></lucide-icon>
              <input
                id="name"
                type="text"
                [(ngModel)]="name"
                name="name"
                placeholder="Mi Restaurante"
                required
                (input)="generateSlug()"
              />
            </div>
          </div>

          <div class="field">
            <label for="slug">Slug (URL amigable)</label>
            <div class="input-wrapper">
              <span class="input-prefix">chatiro.com/</span>
              <input
                id="slug"
                type="text"
                class="slug-input"
                [(ngModel)]="slug"
                name="slug"
                placeholder="mi-restaurante"
                required
                pattern="[a-z0-9-]+"
                (input)="onSlugChange()"
              />
            </div>
            @if (slugStatus()) {
              <div class="slug-feedback" [class.available]="slugStatus() === 'available'" [class.taken]="slugStatus() === 'taken'">
                @if (slugStatus() === 'checking') {
                  <lucide-icon [img]="LoaderIcon" [size]="14" class="spin"></lucide-icon>
                  Verificando...
                } @else if (slugStatus() === 'available') {
                  <lucide-icon [img]="CheckIcon" [size]="14"></lucide-icon>
                  Disponible
                } @else {
                  <lucide-icon [img]="ErrorIcon" [size]="14"></lucide-icon>
                  No disponible
                }
              </div>
            } @else {
              <span class="hint">Solo letras minusculas, numeros y guiones</span>
            }
          </div>

          <button type="submit" class="btn-primary" [disabled]="!name || !slug || saving()">
            @if (saving()) {
              <lucide-icon [img]="LoaderIcon" [size]="18" class="spin"></lucide-icon>
              Creando...
            } @else {
              Empezar
              <lucide-icon [img]="ArrowRightIcon" [size]="18"></lucide-icon>
            }
          </button>
        </form>

        <p class="footer-hint">Podras configurar tu bot, conectar WhatsApp y mas desde el panel</p>
      </div>
    </div>
  `,
  styles: `
    .onboarding-page {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background:
        radial-gradient(ellipse at 30% 20%, rgba(108, 92, 231, 0.12) 0%, transparent 60%),
        radial-gradient(ellipse at 70% 80%, rgba(0, 210, 160, 0.06) 0%, transparent 60%),
        var(--bg-primary);
      padding: 24px;
    }

    .onboarding-card {
      width: 100%;
      max-width: 440px;
      padding: 44px 40px;

      &:hover { transform: none; }
    }

    .card-header {
      text-align: center;
      margin-bottom: 32px;
    }

    .logo {
      width: 64px;
      height: 64px;
      border-radius: 20px;
      background: var(--accent);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      box-shadow: 0 8px 32px var(--accent-glow);
    }

    h1 {
      margin: 0;
      font-size: 26px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    .card-header p {
      margin: 6px 0 0;
      color: var(--text-secondary);
      font-size: 14px;
    }

    /* Alert */
    .alert {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 20px;

      &.error {
        background: rgba(255, 107, 107, 0.1);
        color: var(--danger);
        border: 1px solid rgba(255, 107, 107, 0.2);
      }
    }

    /* Form */
    .form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    label {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .input-icon {
      position: absolute;
      left: 14px;
      color: var(--text-muted);
      pointer-events: none;
    }

    .input-prefix {
      position: absolute;
      left: 14px;
      color: var(--text-muted);
      font-size: 14px;
      font-family: var(--font);
      pointer-events: none;
    }

    input {
      width: 100%;
      padding: 12px 14px 12px 44px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      outline: none;
      transition: all 0.2s ease;
      box-sizing: border-box;

      &::placeholder { color: var(--text-muted); }

      &:focus {
        border-color: var(--accent);
        background: rgba(108, 92, 231, 0.06);
        box-shadow: 0 0 0 3px var(--accent-glow);
      }
    }

    .slug-input {
      padding-left: 110px;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      font-size: 13px;
    }

    .hint {
      font-size: 12px;
      color: var(--text-muted);
    }

    .slug-feedback {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;

      &.available { color: var(--success); }
      &.taken { color: var(--danger); }
    }

    /* Buttons */
    .btn-primary {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 13px;
      border: none;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      font-family: var(--font);
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
      margin-top: 4px;

      &:hover:not(:disabled) {
        background: var(--accent-light);
        transform: translateY(-1px);
        box-shadow: 0 4px 16px var(--accent-glow);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .footer-hint {
      text-align: center;
      margin: 24px 0 0;
      font-size: 13px;
      color: var(--text-muted);
    }

    .spin {
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class OnboardingComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  private tenantService = inject(TenantService);

  error = signal('');
  saving = signal(false);
  slugStatus = signal<'available' | 'taken' | 'checking' | ''>('');

  name = '';
  slug = '';

  SparklesIcon = Sparkles;
  BuildingIcon = Building2;
  LoaderIcon = Loader2;
  CheckIcon = Check;
  ErrorIcon = X;
  ArrowRightIcon = ArrowRight;

  private slugTimeout: any;

  generateSlug() {
    this.slug = this.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    this.onSlugChange();
  }

  onSlugChange() {
    clearTimeout(this.slugTimeout);
    if (!this.slug) { this.slugStatus.set(''); return; }
    this.slugStatus.set('checking');
    this.slugTimeout = setTimeout(() => {
      this.api.checkSlug(this.slug).subscribe({
        next: (res) => this.slugStatus.set(res.available ? 'available' : 'taken'),
      });
    }, 500);
  }

  finish() {
    if (!this.name || !this.slug) return;
    this.saving.set(true);
    this.error.set('');

    // Check slug first
    this.api.checkSlug(this.slug).subscribe({
      next: (res) => {
        if (!res.available) {
          this.saving.set(false);
          this.error.set('Ese slug ya esta en uso. Elige otro.');
          return;
        }

        this.api.createTenant({ name: this.name, slug: this.slug }).subscribe({
          next: () => {
            this.tenantService.invalidate();
            this.router.navigate(['/dashboard']);
          },
          error: (err) => {
            this.saving.set(false);
            this.error.set(err.error?.message || 'Error al crear el negocio');
          },
        });
      },
    });
  }
}
