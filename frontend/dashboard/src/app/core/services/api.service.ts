import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = environment.bffUrl;

  // Tenant
  getMyTenant() {
    return this.http.get<{ tenant: any }>(`${this.baseUrl}/tenant/me`);
  }

  createTenant(data: { name: string; slug: string }) {
    return this.http.post<{ tenant: any }>(`${this.baseUrl}/tenant`, data);
  }

  updateTenantConfig(tenantId: string, config: any) {
    return this.http.patch<{ tenant: any }>(`${this.baseUrl}/tenant/${tenantId}/config`, config);
  }

  checkSlug(slug: string) {
    return this.http.get<{ slug: string; available: boolean }>(`${this.baseUrl}/tenant/slug/check`, {
      params: { slug },
    });
  }

  // WhatsApp
  getWhatsAppQr() {
    return this.http.get<{ qrCode: string }>(`${this.baseUrl}/tenant/whatsapp/connect`);
  }

  getWhatsAppStatus() {
    return this.http.get<{ status: string; phoneNumber?: string }>(`${this.baseUrl}/tenant/whatsapp/status`);
  }
}
