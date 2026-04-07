import { Component, inject, signal, OnInit, NgZone } from '@angular/core';
import { LucideAngularModule, Wifi, WifiOff, AlertCircle, Phone, RefreshCw, MessageCircle } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';
import { environment } from '../../environments/environment';

declare const FB: any;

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
          @case ('disconnected') {
            <div class="center">
              <div class="status-icon warning">
                <lucide-icon [img]="WifiOffIcon" [size]="32"></lucide-icon>
              </div>
              <h2>WhatsApp desconectado</h2>
              <p class="instructions">
                Conecta tu cuenta de WhatsApp Business usando la API oficial de Meta.
                Se abrira una ventana para vincular tu numero.
              </p>
              <button class="btn-primary" (click)="connectWhatsApp()">
                <lucide-icon [img]="MessageIcon" [size]="18"></lucide-icon>
                Conectar WhatsApp
              </button>
            </div>
          }
          @case ('connecting') {
            <div class="center">
              <div class="loading-spinner"></div>
              <p>Conectando con WhatsApp Business...</p>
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
      max-width: 360px;
    }

    .error-msg {
      color: var(--danger);
      font-size: 14px;
      margin: 0;
    }

    .btn-primary {
      display: flex;
      align-items: center;
      gap: 8px;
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
export class WhatsappConnectComponent implements OnInit {
  private api = inject(ApiService);
  private zone = inject(NgZone);
  private fbInitialized = false;

  selectedTenantId = signal<string | null>(null);
  status = signal<'loading' | 'connected' | 'disconnected' | 'connecting' | 'error'>('loading');
  phoneNumber = signal('');
  errorMsg = signal('');
  disconnecting = signal(false);

  WifiIcon = Wifi;
  WifiOffIcon = WifiOff;
  AlertIcon = AlertCircle;
  PhoneIcon = Phone;
  RefreshIcon = RefreshCw;
  MessageIcon = MessageCircle;

  ngOnInit() {
    this.initFacebookSdk();
  }

  onBotChanged(t: any) {
    this.selectedTenantId.set(t.id);
    this.checkStatus();
  }

  checkStatus() {
    const tid = this.selectedTenantId();
    if (!tid) return;
    this.status.set('loading');
    this.api.getWhatsAppStatus(tid).subscribe({
      next: (res) => {
        if (res.status === 'connected') {
          this.status.set('connected');
          this.phoneNumber.set(res.phoneNumber || '');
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

  connectWhatsApp() {
    const tid = this.selectedTenantId();
    if (!tid) return;

    if (typeof FB === 'undefined') {
      this.status.set('error');
      this.errorMsg.set('Facebook SDK no cargado. Recarga la pagina e intenta de nuevo.');
      return;
    }

    this.status.set('connecting');

    FB.login((response: any) => {
      this.zone.run(() => {
        if (response.authResponse?.code) {
          this.api.connectWhatsApp(tid, response.authResponse.code).subscribe({
            next: (res) => {
              this.status.set('connected');
              this.phoneNumber.set(res.phoneNumber);
            },
            error: (err) => {
              this.status.set('error');
              this.errorMsg.set(err.error?.message || 'Error al conectar WhatsApp');
            },
          });
        } else {
          this.status.set('disconnected');
        }
      });
    }, {
      config_id: '', // Meta Login Configuration ID (set when app is created)
      response_type: 'code',
      override_default_response_type: true,
      extras: {
        setup: {},
        featureType: '',
        sessionInfoVersion: 2,
      },
    });
  }

  changeNumber() {
    const tid = this.selectedTenantId();
    if (!tid) return;
    this.disconnecting.set(true);
    this.api.disconnectWhatsApp(tid).subscribe({
      next: () => {
        this.disconnecting.set(false);
        this.phoneNumber.set('');
        this.status.set('disconnected');
      },
      error: (err) => {
        this.disconnecting.set(false);
        this.status.set('error');
        this.errorMsg.set(err.error?.message || err.message || 'No se pudo desconectar');
      },
    });
  }

  private initFacebookSdk() {
    if (this.fbInitialized) return;

    const tryInit = () => {
      if ((window as any).FB) {
        (window as any).FB.init({
          appId: environment.metaAppId,
          autoLogAppEvents: true,
          xfbml: true,
          version: 'v21.0',
        });
        this.fbInitialized = true;
      }
    };

    // SDK may already be loaded
    tryInit();

    // Or wait for it to load
    if (!this.fbInitialized) {
      (window as any).fbAsyncInit = () => {
        tryInit();
      };
    }
  }
}
