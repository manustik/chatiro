import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, MatProgressSpinnerModule],
  template: `
    @if (auth.isLoading()) {
      <div class="loading-screen">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Cargando...</p>
      </div>
    } @else {
      <router-outlet />
    }
  `,
  styles: `
    .loading-screen {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 100vh;
      gap: 16px;
      color: #666;
    }
  `,
})
export class AppComponent {
  auth = inject(AuthService);
}
