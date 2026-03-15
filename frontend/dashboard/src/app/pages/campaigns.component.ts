import { Component } from '@angular/core';
import { LucideAngularModule, Megaphone, Lock } from 'lucide-angular';

@Component({
  selector: 'app-campaigns',
  imports: [LucideAngularModule],
  template: `
    <div class="page">
      <h1>Campañas</h1>
      <p class="subtitle">Envia mensajes masivos a tus contactos</p>
      <div class="glass-card coming-soon">
        <div class="icon-wrapper">
          <lucide-icon [img]="MegaphoneIcon" [size]="48"></lucide-icon>
        </div>
        <h2>Campañas en desarrollo</h2>
        <p>Crea y programa campañas de WhatsApp para comunicarte con tus clientes de forma masiva.</p>
        <div class="features">
          <div class="feature-item"><span class="dot"></span>Plantillas de mensajes personalizables</div>
          <div class="feature-item"><span class="dot"></span>Segmentacion de contactos</div>
          <div class="feature-item"><span class="dot"></span>Programar envios</div>
          <div class="feature-item"><span class="dot"></span>Metricas de campañas</div>
        </div>
        <div class="badge">
          <lucide-icon [img]="LockIcon" [size]="14"></lucide-icon>
          Disponible en plan Professional
        </div>
      </div>
    </div>
  `,
  styles: `
    .page { max-width: 600px; }
    h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { margin: 6px 0 32px; color: var(--text-secondary); font-size: 15px; }
    .coming-soon { padding: 48px 32px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .icon-wrapper { width: 88px; height: 88px; border-radius: 24px; display: flex; align-items: center; justify-content: center; background: var(--accent-glow); color: var(--accent-light); }
    h2 { margin: 0; font-size: 22px; font-weight: 700; }
    p { color: var(--text-secondary); font-size: 14px; max-width: 360px; line-height: 1.6; margin: 0; }
    .features { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; text-align: left; }
    .feature-item { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--text-secondary); }
    .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent-light); flex-shrink: 0; }
    .badge { display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 100px; background: rgba(253, 203, 110, 0.1); border: 1px solid rgba(253, 203, 110, 0.2); color: var(--warning); font-size: 12px; font-weight: 600; margin-top: 8px; }
  `,
})
export class CampaignsComponent {
  MegaphoneIcon = Megaphone;
  LockIcon = Lock;
}
