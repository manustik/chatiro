import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Mail, Lock, LogIn, Loader2 } from 'lucide-angular';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, LucideAngularModule],
  template: `
    <div class="auth-page">
      <div class="auth-card glass-card">
        <div class="auth-header">
          <div class="logo">C</div>
          <h1>Iniciar sesion</h1>
          <p>Accede a tu panel de control</p>
        </div>

        @if (error()) {
          <div class="alert error">{{ error() }}</div>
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
                placeholder="••••••••"
                required
                autocomplete="current-password"
              />
            </div>
          </div>

          <button type="submit" class="btn-primary" [disabled]="loading()">
            @if (loading()) {
              <lucide-icon [img]="LoaderIcon" [size]="18" class="spin"></lucide-icon>
              Entrando...
            } @else {
              <lucide-icon [img]="LoginIcon" [size]="18"></lucide-icon>
              Entrar
            }
          </button>
        </form>

        <div class="divider"><span>o</span></div>

        <button class="btn-outline" (click)="onGoogle()">
          <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          Continuar con Google
        </button>

        <p class="auth-footer">
          ¿No tienes cuenta? <a routerLink="/register">Registrate</a>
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

    .divider {
      display: flex;
      align-items: center;
      margin: 24px 0;

      span {
        padding: 0 16px;
        color: var(--text-muted);
        font-size: 12px;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 1px;
      }

      &::before, &::after {
        content: '';
        flex: 1;
        border-bottom: 1px solid var(--border-glass);
      }
    }

    .btn-outline {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      padding: 12px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: var(--bg-glass-hover);
        border-color: var(--border-glass-hover);
      }
    }

    .auth-footer {
      text-align: center;
      margin: 24px 0 0;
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
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  MailIcon = Mail;
  LockIcon = Lock;
  LoginIcon = LogIn;
  LoaderIcon = Loader2;

  async onSubmit() {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.signIn(this.email, this.password);
      this.router.navigate(['/dashboard']);
    } catch (e: any) {
      this.error.set(e.message || 'Error al iniciar sesion');
    } finally {
      this.loading.set(false);
    }
  }

  async onGoogle() {
    try { await this.auth.signInWithGoogle(); }
    catch (e: any) { this.error.set(e.message || 'Error con Google'); }
  }
}
