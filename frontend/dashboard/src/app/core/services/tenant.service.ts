import { Injectable, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private api = inject(ApiService);
  private _tenant = signal<any | null>(null);
  private _checked = false;

  readonly tenant = this._tenant.asReadonly();

  get isChecked(): boolean {
    return this._checked;
  }

  async loadTenant(): Promise<any | null> {
    if (this._checked) return this._tenant();

    try {
      const { tenant } = await firstValueFrom(this.api.getMyTenant());
      this._tenant.set(tenant);
      this._checked = true;
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) {
        // Server confirmed: no tenant exists
        this._tenant.set(null);
        this._checked = true;
      }
      // Network error or server down — don't cache, retry next time
    }

    return this._tenant();
  }

  /** Force reload after creating a tenant (e.g. onboarding) */
  invalidate() {
    this._checked = false;
    this._tenant.set(null);
  }
}
