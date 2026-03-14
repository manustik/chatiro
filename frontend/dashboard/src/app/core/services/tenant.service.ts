import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private api = inject(ApiService);
  private _tenant = signal<any | null>(null);
  private _checked = false;

  readonly tenant = this._tenant.asReadonly();

  async loadTenant(): Promise<any | null> {
    if (this._checked) return this._tenant();

    try {
      const { tenant } = await firstValueFrom(this.api.getMyTenant());
      this._tenant.set(tenant);
    } catch {
      this._tenant.set(null);
    }

    this._checked = true;
    return this._tenant();
  }

  /** Force reload after creating a tenant (e.g. onboarding) */
  invalidate() {
    this._checked = false;
    this._tenant.set(null);
  }
}
