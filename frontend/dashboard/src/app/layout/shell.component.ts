import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule],
  template: `
    <mat-sidenav-container class="shell">
      <mat-sidenav mode="side" opened class="sidenav">
        <div class="logo">Chatiro</div>
        <mat-nav-list>
          <a mat-list-item routerLink="/dashboard" routerLinkActive="active">
            <mat-icon matListItemIcon>dashboard</mat-icon>
            <span matListItemTitle>Dashboard</span>
          </a>
          <a mat-list-item routerLink="/bot-config" routerLinkActive="active">
            <mat-icon matListItemIcon>smart_toy</mat-icon>
            <span matListItemTitle>Configurar Bot</span>
          </a>
          <a mat-list-item routerLink="/whatsapp" routerLinkActive="active">
            <mat-icon matListItemIcon>chat</mat-icon>
            <span matListItemTitle>WhatsApp</span>
          </a>
        </mat-nav-list>
        <div class="sidenav-footer">
          <button mat-button (click)="auth.signOut()" class="logout-btn">
            <mat-icon>logout</mat-icon>
            Cerrar sesión
          </button>
        </div>
      </mat-sidenav>
      <mat-sidenav-content class="content">
        <mat-toolbar color="primary">
          <span>Panel de Control</span>
        </mat-toolbar>
        <div class="page-content">
          <router-outlet />
        </div>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    .shell { height: 100vh; }
    .sidenav {
      width: 240px;
      display: flex;
      flex-direction: column;
    }
    .logo {
      padding: 24px;
      font-size: 24px;
      font-weight: 700;
      color: #1976d2;
      border-bottom: 1px solid #eee;
    }
    .sidenav-footer {
      margin-top: auto;
      padding: 16px;
      border-top: 1px solid #eee;
    }
    .logout-btn { width: 100%; justify-content: flex-start; }
    .content { display: flex; flex-direction: column; }
    .page-content { padding: 24px; flex: 1; overflow: auto; }
    .active { background: rgba(25, 118, 210, 0.08); }
  `,
})
export class ShellComponent {
  auth = inject(AuthService);
}
