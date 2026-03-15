import { Component } from '@angular/core';
import { LucideAngularModule, Users, Lock } from 'lucide-angular';

@Component({
  selector: 'app-contacts',
  imports: [LucideAngularModule],
  template: `
    <div class="page">
      <h1>Contactos</h1>
      <p class="subtitle">Tu CRM de clientes, leads y citas</p>
      <div class="glass-card coming-soon">
        <div class="icon-wrapper">
          <lucide-icon [img]="UsersIcon" [size]="48"></lucide-icon>
        </div>
        <h2>CRM en desarrollo</h2>
        <p>Gestiona tus contactos, leads capturados por el bot y citas solicitadas.</p>
        <div class="features">
          <div class="feature-item"><span class="dot"></span>Base de datos de contactos</div>
          <div class="feature-item"><span class="dot"></span>Leads capturados automaticamente</div>
          <div class="feature-item"><span class="dot"></span>Calendario de citas</div>
          <div class="feature-item"><span class="dot"></span>Historial de interacciones</div>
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
  `,
})
export class ContactsComponent {
  UsersIcon = Users;
  LockIcon = Lock;
}
