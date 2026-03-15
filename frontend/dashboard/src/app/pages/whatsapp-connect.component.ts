import { Component, inject, signal, OnDestroy } from '@angular/core';
import { LucideAngularModule, Wifi, WifiOff, AlertCircle, QrCode, Phone, RefreshCw } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

@Component({
  selector: 'app-whatsapp-connect',
  imports: [LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>WhatsApp</h1>
          <p class="subtitle">Conecta tu numero de WhatsApp para activar el bot</p>
        </div>
        <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
      </div>

      <div class="glass-card connect-card">
        @switch (status()) {
          @case ('loading') {
            <div class="center">
              <div class="loading-spinner"></div>
              <p>Cargando estado de conexion...</p>
            </div>
          }
          @case ('connected') {
            <div class="center">
              <div class="status-icon success">
                <lucide-icon [img]="WifiIcon" [size]="32"></lucide-icon>
              </div>
              <h2>WhatsApp conectado</h2>
              @if (phoneNumber()) {
                <div class="phone-badge">
                  <lucide-icon [img]="PhoneIcon" [size]="16"></lucide-icon>
                  {{ phoneNumber() }}
                </div>
              }
              <button class="btn-outline" (click)="changeNumber()" [disabled]="disconnecting()">
                @if (disconnecting()) {
                  <div class="btn-spinner"></div>
                  Desconectando...
                } @else {
                  <lucide-icon [img]="RefreshIcon" [size]="16"></lucide-icon>
                  Cambiar numero
                }
              </button>
            </div>
          }
          @case ('qr') {
            <div class="center">
              <div class="status-icon accent">
                <lucide-icon [img]="QrCodeIcon" [size]="32"></lucide-icon>
              </div>
              <h2>Escanea el codigo QR</h2>
              <p class="instructions">Abre WhatsApp > Dispositivos vinculados > Vincular dispositivo</p>
              @if (qrCode()) {
                <div class="qr-container">
                  <img [src]="qrCode()" alt="QR Code" class="qr-image">
                </div>
              } @else {
                <div class="qr-container qr-loading">
                  <div class="loading-spinner"></div>
                </div>
              }
              <button class="btn-outline" (click)="checkStatus()">
                <lucide-icon [img]="RefreshIcon" [size]="16"></lucide-icon>
                Ya lo escanee
              </button>
            </div>
          }
          @case ('disconnected') {
            <div class="center">
              <div class="status-icon warning">
                <lucide-icon [img]="WifiOffIcon" [size]="32"></lucide-icon>
              </div>
              <h2>WhatsApp desconectado</h2>
              <p class="instructions">Conecta tu WhatsApp para que el bot pueda responder.</p>
              <button class="btn-primary" (click)="loadQr()">Conectar WhatsApp</button>
            </div>
          }
          @case ('error') {
            <div class="center">
              <div class="status-icon danger">
                <lucide-icon [img]="AlertIcon" [size]="32"></lucide-icon>
              </div>
              <h2>Error</h2>
              <p class="error-msg">{{ errorMsg() }}</p>
              <button class="btn-outline" (click)="checkStatus()">
                <lucide-icon [img]="RefreshIcon" [size]="16"></lucide-icon>
                Reintentar
              </button>
            </div>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .page { max-width: 600px; }

    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }

    h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    .subtitle {
      margin: 6px 0 0;
      color: var(--text-secondary);
      font-size: 15px;
    }

    .connect-card {
      padding: 48px 32px;
    }

    .center {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      text-align: center;
    }

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
    }

    .status-icon {
      width: 72px;
      height: 72px;
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: center;

      &.success {
        background: var(--success-glow);
        color: var(--success);
        box-shadow: 0 0 30px var(--success-glow);
      }
      &.warning {
        background: var(--warning-glow);
        color: var(--warning);
      }
      &.accent {
        background: var(--accent-glow);
        color: var(--accent-light);
      }
      &.danger {
        background: var(--danger-glow);
        color: var(--danger);
      }
    }

    .phone-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 20px;
      border-radius: 100px;
      background: var(--bg-glass);
      border: 1px solid var(--border-glass);
      font-size: 16px;
      font-weight: 600;
      color: var(--text-primary);
    }

    .instructions {
      color: var(--text-secondary);
      font-size: 14px;
      margin: 0;
      max-width: 320px;
    }

    .error-msg {
      color: var(--danger);
      font-size: 14px;
      margin: 0;
    }

    .qr-container {
      width: 280px;
      height: 280px;
      border-radius: var(--radius);
      overflow: hidden;
      background: white;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 40px var(--accent-glow);
    }

    .qr-loading {
      background: var(--bg-glass);
    }

    .qr-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .btn-primary {
      padding: 12px 28px;
      border: none;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        background: var(--accent-light);
        transform: translateY(-1px);
        box-shadow: 0 4px 20px var(--accent-glow);
      }
    }

    .btn-outline {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 24px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: var(--bg-glass);
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover {
        border-color: var(--border-glass-hover);
        color: var(--text-primary);
        background: var(--bg-glass-hover);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .loading-spinner {
      width: 36px;
      height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .btn-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid var(--border-glass);
      border-top-color: var(--text-primary);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `,
})
export class WhatsappConnectComponent implements OnDestroy {
  private api = inject(ApiService);
  private pollTimer: any;

  selectedTenantId = signal<string | null>(null);
  status = signal<'loading' | 'connected' | 'disconnected' | 'qr' | 'error'>('loading');
  qrCode = signal('');
  phoneNumber = signal('');
  errorMsg = signal('');
  disconnecting = signal(false);

  WifiIcon = Wifi;
  WifiOffIcon = WifiOff;
  AlertIcon = AlertCircle;
  QrCodeIcon = QrCode;
  PhoneIcon = Phone;
  RefreshIcon = RefreshCw;

  ngOnDestroy() {
    clearInterval(this.pollTimer);
  }

  onBotChanged(t: any) {
    clearInterval(this.pollTimer);
    this.selectedTenantId.set(t.id);
    this.checkStatus();
  }

  private getTenantId(): string | null {
    return this.selectedTenantId();
  }

  checkStatus() {
    const tid = this.getTenantId();
    if (!tid) return;
    this.status.set('loading');
    this.api.getWhatsAppStatus(tid).subscribe({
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
        this.errorMsg.set(err.error?.message || err.message || 'No se pudo conectar con el servidor');
      },
    });
  }

  loadQr() {
    const tid = this.getTenantId();
    if (!tid) return;
    this.status.set('qr');
    this.qrCode.set('');
    this.api.getWhatsAppQr(tid).subscribe({
      next: (res) => {
        this.qrCode.set(res.qrCode);
        this.startPolling();
      },
      error: (err) => {
        this.status.set('error');
        this.errorMsg.set(err.error?.message || err.message || 'No se pudo obtener el QR');
      },
    });
  }

  changeNumber() {
    const tid = this.getTenantId();
    if (!tid) return;
    this.disconnecting.set(true);
    this.api.disconnectWhatsApp(tid).subscribe({
      next: () => {
        this.disconnecting.set(false);
        this.phoneNumber.set('');
        this.loadQr();
      },
      error: (err) => {
        this.disconnecting.set(false);
        this.status.set('error');
        this.errorMsg.set(err.error?.message || err.message || 'No se pudo desconectar');
      },
    });
  }

  private startPolling() {
    const tid = this.getTenantId();
    if (!tid) return;
    clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      this.api.getWhatsAppStatus(tid).subscribe({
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
