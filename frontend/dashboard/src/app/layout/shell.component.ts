import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { LucideAngularModule, LayoutDashboard, Bot, MessageCircle, LogOut, Sparkles, Inbox, Users, BarChart3, Megaphone, Zap, Settings } from 'lucide-angular';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <lucide-icon [img]="SparklesIcon" [size]="22"></lucide-icon>
            <span>Chatiro</span>
          </div>
        </div>

        <nav class="nav-menu">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="DashboardIcon" [size]="20"></lucide-icon>
            <span>Dashboard</span>
          </a>
          <a routerLink="/conversations" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="InboxIcon" [size]="20"></lucide-icon>
            <span>Conversaciones</span>
          </a>
          <a routerLink="/contacts" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="UsersIcon" [size]="20"></lucide-icon>
            <span>Contactos</span>
          </a>

          <div class="nav-divider"></div>

          <a routerLink="/bot-config" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="BotIcon" [size]="20"></lucide-icon>
            <span>Configurar Bot</span>
          </a>
          <a routerLink="/whatsapp" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="MessageIcon" [size]="20"></lucide-icon>
            <span>WhatsApp</span>
          </a>
          <a routerLink="/campaigns" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="CampaignsIcon" [size]="20"></lucide-icon>
            <span>Campañas</span>
          </a>
          <a routerLink="/automations" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="AutomationsIcon" [size]="20"></lucide-icon>
            <span>Automatizaciones</span>
          </a>

          <div class="nav-divider"></div>

          <a routerLink="/analytics" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="AnalyticsIcon" [size]="20"></lucide-icon>
            <span>Analytics</span>
          </a>
          <a routerLink="/settings" routerLinkActive="active" class="nav-item">
            <lucide-icon [img]="SettingsIcon" [size]="20"></lucide-icon>
            <span>Ajustes</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <button class="nav-item logout" (click)="auth.signOut()">
            <lucide-icon [img]="LogOutIcon" [size]="20"></lucide-icon>
            <span>Cerrar sesion</span>
          </button>
        </div>
      </aside>

      <main class="main-content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .shell {
      display: flex;
      height: 100vh;
      background: var(--bg-primary);
    }

    .sidebar {
      width: 260px;
      min-width: 260px;
      display: flex;
      flex-direction: column;
      background: var(--bg-glass);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-right: 1px solid var(--border-glass);
      padding: 0;
      overflow: hidden;
    }

    .sidebar-header {
      padding: 28px 24px 20px;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.5px;
      background: linear-gradient(135deg, var(--accent-light), var(--accent));
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .nav-menu {
      flex: 1;
      padding: 8px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      border: none;
      background: none;
      width: 100%;
      text-align: left;
      font-family: var(--font);
      transition: all 0.2s ease;
      box-sizing: border-box;

      &:hover {
        color: var(--text-primary);
        background: rgba(255, 255, 255, 0.06);
      }

      &.active {
        color: var(--accent-light);
        background: var(--accent-glow);
      }
    }

    .nav-divider {
      height: 1px;
      background: var(--border-glass);
      margin: 8px 4px;
    }

    .sidebar-footer {
      padding: 12px;
      border-top: 1px solid var(--border-glass);
    }

    .logout {
      color: var(--text-muted);
      &:hover { color: var(--danger); }
    }

    .main-content {
      flex: 1;
      overflow-y: auto;
      padding: 32px 40px;
      background:
        radial-gradient(ellipse at 20% 0%, rgba(108, 92, 231, 0.08) 0%, transparent 60%),
        radial-gradient(ellipse at 80% 100%, rgba(0, 210, 160, 0.05) 0%, transparent 60%),
        var(--bg-primary);
    }
  `,
})
export class ShellComponent {
  auth = inject(AuthService);

  DashboardIcon = LayoutDashboard;
  InboxIcon = Inbox;
  UsersIcon = Users;
  BotIcon = Bot;
  MessageIcon = MessageCircle;
  CampaignsIcon = Megaphone;
  AutomationsIcon = Zap;
  AnalyticsIcon = BarChart3;
  SettingsIcon = Settings;
  LogOutIcon = LogOut;
  SparklesIcon = Sparkles;
}
