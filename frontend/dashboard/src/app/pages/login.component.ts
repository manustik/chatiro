import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="auth-container">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Iniciar sesión en Chatiro</mat-card-title>
          <mat-card-subtitle>Accede a tu panel de control</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          @if (error()) {
            <div class="error-message">{{ error() }}</div>
          }
          <form (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" [(ngModel)]="email" name="email" required>
              <mat-icon matPrefix>email</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Contraseña</mat-label>
              <input matInput type="password" [(ngModel)]="password" name="password" required>
              <mat-icon matPrefix>lock</mat-icon>
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" class="full-width" [disabled]="loading()">
              @if (loading()) { Entrando... } @else { Entrar }
            </button>
          </form>
          <div class="divider"><span>o</span></div>
          <button mat-stroked-button class="full-width" (click)="onGoogle()">
            Continuar con Google
          </button>
        </mat-card-content>
        <mat-card-actions align="end">
          <a mat-button routerLink="/register">¿No tienes cuenta? Regístrate</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: `
    .auth-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f5f5f5; }
    .auth-card { width: 100%; max-width: 420px; padding: 24px; }
    .full-width { width: 100%; }
    .error-message { background: #fdecea; color: #d32f2f; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 14px; }
    .divider { display: flex; align-items: center; margin: 20px 0;
      span { padding: 0 16px; color: #999; font-size: 14px; }
      &::before, &::after { content: ''; flex: 1; border-bottom: 1px solid #ddd; }
    }
    mat-form-field { margin-bottom: 4px; }
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  async onSubmit() {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.auth.signIn(this.email, this.password);
      this.router.navigate(['/dashboard']);
    } catch (e: any) {
      this.error.set(e.message || 'Error al iniciar sesión');
    } finally {
      this.loading.set(false);
    }
  }

  async onGoogle() {
    try { await this.auth.signInWithGoogle(); }
    catch (e: any) { this.error.set(e.message || 'Error con Google'); }
  }
}
