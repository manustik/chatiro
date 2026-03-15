import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Mail, Lock, UserPlus, Loader2 } from 'lucide-angular';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="auth-page">
      <div class="auth-card glass-card">
        <div class="auth-header">
          <div class="logo">C</div>
          <h1>Crear cuenta</h1>
          <p>Empieza tu prueba gratuita</p>
        </div>

        @if (error()) {
          <div class="alert error">{{ error() }}</div>
        }
        @if (success()) {
          <div class="alert success">{{ success() }}</div>
        }

        <form (ngSubmit)="onSubmit()" class="auth-form">
          <div class="field">
            <label for="email">Email</label>
            <div class="input-wrapper">
              <lucide-icon [img]="MailIcon" [size]="18" class="input-icon"></lucide-icon>
              <input
                id="email"
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="tu@email.com"
                required
                autocomplete="email"
              />
            </div>
          </div>

          <div class="field">
            <label for="password">Contrasena</label>
            <div class="input-wrapper">
              <lucide-icon [img]="LockIcon" [size]="18" class="input-icon"></lucide-icon>
              <input
                id="password"
                type="password"
                [(ngModel)]="password"
                name="password"
                placeholder="Minimo 6 caracteres"
                required
                minlength="6"
                autocomplete="new-password"
              />
            </div>
          </div>

          <button type="submit" class="btn-primary" [disabled]="loading()">
            @if (loading()) {
              <lucide-icon [img]="LoaderIcon" [size]="18" class="spin"></lucide-icon>
              Creando cuenta...
            } @else {
              <lucide-icon [img]="RegisterIcon" [size]="18"></lucide-icon>
              Crear cuenta
            }
          </button>
        </form>

        <p class="auth-footer">
          ¿Ya tienes cuenta? <a routerLink="/login">Inicia sesion</a>
        </p>
      </div>
    </div>
  `,
  styles: `
    .auth-page {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: var(--bg-primary);
      padding: 24px;
    }

    .auth-card {
      width: 100%;
      max-width: 400px;
      padding: 40px 36px;

      &:hover {
        transform: none;
      }
    }

    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }

    .logo {
      width: 56px;
      height: 56px;
      border-radius: 16px;
      background: var(--accent);
      color: white;
      font-size: 24px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      box-shadow: 0 8px 24px var(--accent-glow);
    }

    h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    .auth-header p {
      margin: 6px 0 0;
      color: var(--text-secondary);
      font-size: 14px;
    }

    .alert {
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 20px;

      &.error {
        background: var(--danger-glow);
        color: var(--danger);
        border: 1px solid rgba(255, 107, 107, 0.2);
      }

      &.success {
        background: var(--success-glow);
        color: var(--success);
        border: 1px solid rgba(0, 210, 160, 0.2);
      }
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 18px;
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

      &::placeholder {
        color: var(--text-muted);
      }

      &:focus {
        border-color: var(--accent);
        background: rgba(108, 92, 231, 0.06);
        box-shadow: 0 0 0 3px var(--accent-glow);
      }
    }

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
      font-size: 14px;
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
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .auth-footer {
      text-align: center;
      margin: 28px 0 0;
      font-size: 13px;
      color: var(--text-secondary);

      a {
        color: var(--accent-light);
        text-decoration: none;
        font-weight: 600;

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .spin {
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class RegisterComponent {
  private auth = inject(AuthService);

  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  success = signal('');

  MailIcon = Mail;
  LockIcon = Lock;
  RegisterIcon = UserPlus;
  LoaderIcon = Loader2;

  async onSubmit() {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    try {
      await this.auth.signUp(this.email, this.password);
      this.success.set('Cuenta creada. Revisa tu email para confirmar.');
    } catch (e: any) {
      this.error.set(e.message || 'Error al crear cuenta');
    } finally {
      this.loading.set(false);
    }
  }
}
