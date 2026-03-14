import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatStepperModule } from '@angular/material/stepper';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../core/services/api.service';
import { TenantService } from '../core/services/tenant.service';

@Component({
  selector: 'app-onboarding',
  imports: [FormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatStepperModule, MatIconModule],
  template: `
    <div class="onboarding-container">
      <mat-card class="onboarding-card">
        <mat-card-header>
          <mat-card-title>Configura tu negocio</mat-card-title>
          <mat-card-subtitle>Paso {{ step() }} de 2</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          @if (error()) { <div class="error-message">{{ error() }}</div> }

          @if (step() === 1) {
            <form (ngSubmit)="nextStep()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Nombre del negocio</mat-label>
                <input matInput [(ngModel)]="name" name="name" required>
              </mat-form-field>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Slug (URL amigable)</mat-label>
                <input matInput [(ngModel)]="slug" name="slug" required
                  pattern="[a-z0-9-]+" placeholder="mi-negocio">
                <mat-hint>Solo letras minúsculas, números y guiones</mat-hint>
              </mat-form-field>
              @if (slugStatus()) {
                <p class="slug-status" [class.available]="slugStatus() === 'available'"
                   [class.taken]="slugStatus() === 'taken'">
                  @if (slugStatus() === 'available') { Slug disponible }
                  @else if (slugStatus() === 'taken') { Slug no disponible }
                  @else { Verificando... }
                </p>
              }
              <button mat-flat-button color="primary" type="submit" class="full-width"
                [disabled]="!name || !slug">
                Siguiente
              </button>
            </form>
          }

          @if (step() === 2) {
            <form (ngSubmit)="finish()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Nombre del bot</mat-label>
                <input matInput [(ngModel)]="botName" name="botName" placeholder="Asistente Virtual">
              </mat-form-field>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Descripción del negocio</mat-label>
                <textarea matInput [(ngModel)]="description" name="description" rows="3"></textarea>
              </mat-form-field>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Sector</mat-label>
                <input matInput [(ngModel)]="sector" name="sector" placeholder="Restaurante, Clínica, etc.">
              </mat-form-field>
              <div class="actions">
                <button mat-stroked-button type="button" (click)="step.set(1)">Atrás</button>
                <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
                  @if (saving()) { Creando... } @else { Crear negocio }
                </button>
              </div>
            </form>
          }
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: `
    .onboarding-container { display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #f5f5f5; }
    .onboarding-card { width: 100%; max-width: 500px; padding: 24px; }
    .full-width { width: 100%; }
    .error-message { background: #fdecea; color: #d32f2f; padding: 12px; border-radius: 8px; margin-bottom: 16px; font-size: 14px; }
    .slug-status { font-size: 13px; margin: -8px 0 12px; }
    .slug-status.available { color: #4caf50; }
    .slug-status.taken { color: #f44336; }
    .actions { display: flex; gap: 12px; justify-content: flex-end; }
    mat-form-field { margin-bottom: 4px; }
  `,
})
export class OnboardingComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  private tenantService = inject(TenantService);

  step = signal(1);
  error = signal('');
  saving = signal(false);
  slugStatus = signal<'available' | 'taken' | 'checking' | ''>('');

  name = '';
  slug = '';
  botName = '';
  description = '';
  sector = '';

  private slugTimeout: any;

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

  nextStep() {
    if (!this.name || !this.slug) return;
    this.api.checkSlug(this.slug).subscribe({
      next: (res) => {
        if (res.available) {
          this.step.set(2);
          this.error.set('');
        } else {
          this.error.set('Ese slug ya está en uso. Elige otro.');
        }
      },
    });
  }

  finish() {
    this.saving.set(true);
    this.error.set('');
    this.api.createTenant({ name: this.name, slug: this.slug }).subscribe({
      next: (res) => {
        const tenantId = res.tenant.id;
        const config: any = {};
        if (this.botName) config.botName = this.botName;
        if (this.description) config.businessDescription = this.description;
        if (this.sector) config.sector = this.sector;

        this.tenantService.invalidate();

        if (Object.keys(config).length) {
          this.api.updateTenantConfig(tenantId, config).subscribe({
            next: () => this.router.navigate(['/dashboard']),
            error: () => this.router.navigate(['/dashboard']),
          });
        } else {
          this.router.navigate(['/dashboard']);
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'Error al crear el negocio');
      },
    });
  }
}
