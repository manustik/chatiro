import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { tenantGuard, noTenantGuard } from './core/guards/tenant.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register.component').then(m => m.RegisterComponent),
  },
  {
    path: 'onboarding',
    canActivate: [authGuard, noTenantGuard],
    loadComponent: () => import('./pages/onboarding.component').then(m => m.OnboardingComponent),
  },
  {
    path: '',
    canActivate: [authGuard, tenantGuard],
    loadComponent: () => import('./layout/shell.component').then(m => m.ShellComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'conversations', loadComponent: () => import('./pages/conversations.component').then(m => m.ConversationsComponent) },
      { path: 'contacts', loadComponent: () => import('./pages/contacts.component').then(m => m.ContactsComponent) },
      { path: 'bot-config', loadComponent: () => import('./pages/bot-config.component').then(m => m.BotConfigComponent) },
      { path: 'whatsapp', loadComponent: () => import('./pages/whatsapp-connect.component').then(m => m.WhatsappConnectComponent) },
      { path: 'campaigns', loadComponent: () => import('./pages/campaigns.component').then(m => m.CampaignsComponent) },
      { path: 'automations', loadComponent: () => import('./pages/automations.component').then(m => m.AutomationsComponent) },
      { path: 'analytics', loadComponent: () => import('./pages/analytics.component').then(m => m.AnalyticsComponent) },
      { path: 'settings', loadComponent: () => import('./pages/settings.component').then(m => m.SettingsComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', loadComponent: () => import('./pages/not-found.component').then(m => m.NotFoundComponent) },
];
