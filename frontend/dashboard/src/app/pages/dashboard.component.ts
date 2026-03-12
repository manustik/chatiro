import { Component, inject, signal, OnInit } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/services/api.service';

@Component({
  selector: 'app-dashboard',
  imports: [MatCardModule, MatIconModule, MatProgressBarModule, RouterLink],
  template: `
    <h2>Dashboard</h2>
    @if (tenant()) {
      <div class="cards">
        <mat-card>
          <mat-card-header>
            <mat-icon matCardAvatar>chat</mat-icon>
            <mat-card-title>WhatsApp</mat-card-title>
            <mat-card-subtitle>
              @if (tenant().whatsappConnected) { Conectado } @else { Desconectado }
            </mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (tenant().whatsappConnected) {
              <p class="phone">{{ tenant().whatsappPhoneNumber }}</p>
            } @else {
              <a routerLink="/whatsapp" class="link">Conectar ahora</a>
            }
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-icon matCardAvatar>message</mat-icon>
            <mat-card-title>Mensajes del mes</mat-card-title>
            <mat-card-subtitle>{{ tenant().messagesUsed }} / {{ tenant().messagesPerMonth }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <mat-progress-bar mode="determinate"
              [value]="(tenant().messagesUsed / tenant().messagesPerMonth) * 100">
            </mat-progress-bar>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-icon matCardAvatar>smart_toy</mat-icon>
            <mat-card-title>Bot</mat-card-title>
            <mat-card-subtitle>{{ tenant().botName || 'Sin configurar' }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <a routerLink="/bot-config" class="link">Configurar bot</a>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-icon matCardAvatar>badge</mat-icon>
            <mat-card-title>Plan</mat-card-title>
            <mat-card-subtitle>{{ tenant().plan }}</mat-card-subtitle>
          </mat-card-header>
        </mat-card>
      </div>
    } @else if (loading()) {
      <p>Cargando...</p>
    } @else {
      <p>No tienes un negocio configurado. <a routerLink="/onboarding">Configúralo aquí</a>.</p>
    }
  `,
  styles: `
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; margin-top: 16px; }
    .phone { font-size: 18px; font-weight: 500; margin-top: 8px; }
    .link { color: #1976d2; text-decoration: none; font-weight: 500; }
    .link:hover { text-decoration: underline; }
    h2 { margin-top: 0; }
  `,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  tenant = signal<any>(null);
  loading = signal(true);

  ngOnInit() {
    this.api.getMyTenant().subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
