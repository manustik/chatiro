import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, SearchX } from 'lucide-angular';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="container">
      <div class="glass-card card">
        <div class="icon-wrapper">
          <lucide-icon [img]="SearchXIcon" [size]="48"></lucide-icon>
        </div>
        <h1>404</h1>
        <p>Pagina no encontrada</p>
        <a routerLink="/dashboard" class="btn">Ir al dashboard</a>
      </div>
    </div>
  `,
  styles: `
    .container {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 24px;
      background: var(--bg-primary, #0a0a0f);
    }
    .card {
      padding: 64px 48px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      max-width: 420px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 20px;
    }
    .icon-wrapper {
      width: 88px;
      height: 88px;
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(108, 92, 231, 0.12);
      color: #a29bfe;
    }
    h1 {
      margin: 0;
      font-size: 64px;
      font-weight: 800;
      letter-spacing: -2px;
      color: var(--text-primary, #fff);
    }
    p {
      margin: 0;
      color: var(--text-secondary, #999);
      font-size: 16px;
    }
    .btn {
      display: inline-flex;
      padding: 12px 28px;
      border-radius: 12px;
      background: var(--accent, #6c5ce7);
      color: white;
      text-decoration: none;
      font-weight: 600;
      font-size: 14px;
      margin-top: 8px;
      transition: opacity 0.2s;
    }
    .btn:hover { opacity: 0.85; }
  `,
})
export class NotFoundComponent {
  SearchXIcon = SearchX;
}
