import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../core/services/api.service';

@Component({
  selector: 'app-whatsapp-connect',
  imports: [MatCardModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  template: `
    <h2>Conectar WhatsApp</h2>
    <mat-card class="connect-card">
      <mat-card-content>
        @switch (status()) {
          @case ('loading') {
            <div class="center">
              <mat-spinner diameter="48"></mat-spinner>
              <p>Cargando estado de conexión...</p>
            </div>
          }
          @case ('connected') {
            <div class="center">
              <mat-icon class="big-icon success">check_circle</mat-icon>
              <h3>WhatsApp conectado</h3>
              <p>Número: {{ phoneNumber() }}</p>
              <button mat-stroked-button (click)="loadQr()">Reconectar</button>
            </div>
          }
          @case ('qr') {
            <div class="center">
              <h3>Escanea el código QR</h3>
              <p>Abre WhatsApp en tu teléfono > Dispositivos vinculados > Vincular dispositivo</p>
              @if (qrCode()) {
                <img [src]="qrCode()" alt="QR Code" class="qr-image">
              } @else {
                <mat-spinner diameter="48"></mat-spinner>
              }
              <button mat-stroked-button (click)="checkStatus()">Ya lo escaneé</button>
            </div>
          }
          @case ('disconnected') {
            <div class="center">
              <mat-icon class="big-icon warn">wifi_off</mat-icon>
              <h3>WhatsApp desconectado</h3>
              <p>Conecta tu WhatsApp para que el bot pueda responder.</p>
              <button mat-flat-button color="primary" (click)="loadQr()">Conectar WhatsApp</button>
            </div>
          }
          @case ('error') {
            <div class="center">
              <mat-icon class="big-icon error">error</mat-icon>
              <h3>Error</h3>
              <p>{{ errorMsg() }}</p>
              <button mat-stroked-button (click)="checkStatus()">Reintentar</button>
            </div>
          }
        }
      </mat-card-content>
    </mat-card>
  `,
  styles: `
    .connect-card { max-width: 500px; padding: 24px; }
    .center { display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; }
    .big-icon { font-size: 64px; width: 64px; height: 64px; }
    .success { color: #4caf50; }
    .warn { color: #ff9800; }
    .error { color: #f44336; }
    .qr-image { max-width: 300px; border: 1px solid #eee; border-radius: 8px; }
    h2 { margin-top: 0; }
  `,
})
export class WhatsappConnectComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private pollTimer: any;

  status = signal<'loading' | 'connected' | 'disconnected' | 'qr' | 'error'>('loading');
  qrCode = signal('');
  phoneNumber = signal('');
  errorMsg = signal('');

  ngOnInit() {
    this.checkStatus();
  }

  ngOnDestroy() {
    clearInterval(this.pollTimer);
  }

  checkStatus() {
    this.status.set('loading');
    this.api.getWhatsAppStatus().subscribe({
      next: (res) => {
        if (res.status === 'connected') {
          this.status.set('connected');
          this.phoneNumber.set(res.phoneNumber || '');
          clearInterval(this.pollTimer);
        } else {
          this.status.set('disconnected');
        }
      },
      error: (err) => {
        this.status.set('error');
        this.errorMsg.set(err.message || 'No se pudo conectar con el servidor');
      },
    });
  }

  loadQr() {
    this.status.set('qr');
    this.qrCode.set('');
    this.api.getWhatsAppQr().subscribe({
      next: (res) => {
        this.qrCode.set(res.qrCode);
        this.startPolling();
      },
      error: (err) => {
        this.status.set('error');
        this.errorMsg.set(err.message || 'No se pudo obtener el QR');
      },
    });
  }

  private startPolling() {
    clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      this.api.getWhatsAppStatus().subscribe({
        next: (res) => {
          if (res.status === 'connected') {
            this.status.set('connected');
            this.phoneNumber.set(res.phoneNumber || '');
            clearInterval(this.pollTimer);
          }
        },
      });
    }, 5000);
  }
}
