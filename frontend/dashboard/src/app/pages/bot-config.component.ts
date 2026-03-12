import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../core/services/api.service';

@Component({
  selector: 'app-bot-config',
  imports: [FormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSnackBarModule],
  template: `
    <h2>Configurar Bot</h2>
    @if (tenant()) {
      <mat-card class="config-card">
        <mat-card-content>
          <form (ngSubmit)="save()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Nombre del bot</mat-label>
              <input matInput [(ngModel)]="config.botName" name="botName">
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Mensaje de bienvenida</mat-label>
              <textarea matInput [(ngModel)]="config.welcomeMessage" name="welcomeMessage" rows="3"></textarea>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Descripción del negocio</mat-label>
              <textarea matInput [(ngModel)]="config.businessDescription" name="businessDescription" rows="3"></textarea>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Sector</mat-label>
              <input matInput [(ngModel)]="config.sector" name="sector">
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>FAQ / Información del negocio</mat-label>
              <textarea matInput [(ngModel)]="config.faqContent" name="faqContent" rows="6"
                placeholder="Escribe aquí la información que el bot usará para responder preguntas..."></textarea>
            </mat-form-field>
            <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
              @if (saving()) { Guardando... } @else { Guardar configuración }
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    } @else {
      <p>Cargando...</p>
    }
  `,
  styles: `
    .config-card { max-width: 600px; padding: 16px; }
    .full-width { width: 100%; }
    h2 { margin-top: 0; }
    mat-form-field { margin-bottom: 4px; }
  `,
})
export class BotConfigComponent implements OnInit {
  private api = inject(ApiService);
  private snack = inject(MatSnackBar);

  tenant = signal<any>(null);
  saving = signal(false);

  config = {
    botName: '',
    welcomeMessage: '',
    businessDescription: '',
    sector: '',
    faqContent: '',
  };

  ngOnInit() {
    this.api.getMyTenant().subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        if (res.tenant) {
          this.config.botName = res.tenant.botName || '';
          this.config.welcomeMessage = res.tenant.welcomeMessage || '';
          this.config.businessDescription = res.tenant.businessDescription || '';
          this.config.sector = res.tenant.sector || '';
          this.config.faqContent = res.tenant.faqContent || '';
        }
      },
    });
  }

  save() {
    const t = this.tenant();
    if (!t) return;
    this.saving.set(true);
    this.api.updateTenantConfig(t.id, this.config).subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        this.saving.set(false);
        this.snack.open('Configuración guardada', 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving.set(false);
        this.snack.open('Error al guardar', 'OK', { duration: 3000 });
      },
    });
  }
}
