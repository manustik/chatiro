import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private api = inject(ApiService);
  private _tenants = signal<any[]>([]);
  private _selectedId = signal<string | null>(null);
  private _checked = false;

  readonly tenants = this._tenants.asReadonly();
  readonly selectedTenant = computed(() => {
    const id = this._selectedId();
    return this._tenants().find((t) => t.id === id) || null;
  });

  /** Backwards compatible — returns first tenant or selected */
  readonly tenant = computed(() => {
    return this.selectedTenant() || this._tenants()[0] || null;
  });

  get isChecked(): boolean {
    return this._checked;
  }

  async loadTenant(): Promise<any | null> {
    if (this._checked) return this.tenant();

    try {
      const res = await firstValueFrom(this.api.getMyTenant());
      const tenants = res.tenants || (res.tenant ? [res.tenant] : []);
      this._tenants.set(tenants);
      this._checked = true;

      // Restore selection from localStorage or default to first
      const savedId = localStorage.getItem('chatiro:selectedTenant');
      if (savedId && tenants.some((t: any) => t.id === savedId)) {
        this._selectedId.set(savedId);
      } else if (tenants.length) {
        this._selectedId.set(tenants[0].id);
      }
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) {
        this._tenants.set([]);
        this._checked = true;
      }
    }

    return this.tenant();
  }

  selectTenant(tenantId: string) {
    this._selectedId.set(tenantId);
    localStorage.setItem('chatiro:selectedTenant', tenantId);
  }

  /** Force reload after creating a tenant */
  invalidate() {
    this._checked = false;
    this._tenants.set([]);
    this._selectedId.set(null);
  }

  /** Reload tenants from API without resetting selection */
  async reload() {
    this._checked = false;
    await this.loadTenant();
  }
}
