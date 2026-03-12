import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  template: `
    <div class="auth-container">
      <mat-card class="auth-card">
        <mat-card-header>
          <mat-card-title>Crear cuenta en Chatiro</mat-card-title>
          <mat-card-subtitle>Empieza tu prueba gratuita</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          @if (error()) { <div class="error-message">{{ error() }}</div> }
          @if (success()) { <div class="success-message">{{ success() }}</div> }
          <form (ngSubmit)="onSubmit()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" [(ngModel)]="email" name="email" required>
              <mat-icon matPrefix>email</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Contraseña</mat-label>
              <input matInput type="password" [(ngModel)]="password" name="password" required minlength="6">
              <mat-icon matPrefix>lock</mat-icon>
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" class="full-width" [disabled]="loading()">
              @if (loading()) { Creando cuenta... } @else { Crear cuenta }
            </button>
          </form>
        </mat-card-content>
        <mat-card-actions align="end">
          <a mat-button routerLink="/login">¿Ya tienes cuenta? Inicia sesión</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: `
    .auth-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f5f5f5; }
    .auth-card { width: 100%; max-width: 420px; padding: 24px; }
    .full-width { width: 100%; }
    .error-message { background: #fdecea; color: #d32f2f; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 14px; }
    .success-message { background: #e8f5e9; color: #2e7d32; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 14px; }
    mat-form-field { margin-bottom: 4px; }
  `,
})
export class RegisterComponent {
  private auth = inject(AuthService);
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  success = signal('');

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
