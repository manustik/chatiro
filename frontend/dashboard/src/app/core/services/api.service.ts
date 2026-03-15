import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = environment.bffUrl;

  // Tenant
  getMyTenant() {
    return this.http.get<{ tenant: any; tenants: any[] }>(`${this.baseUrl}/tenant/me`);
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
  getWhatsAppQr(tenantId: string) {
    return this.http.get<{ qrCode: string }>(`${this.baseUrl}/tenant/${tenantId}/whatsapp/connect`);
  }

  getWhatsAppStatus(tenantId: string) {
    return this.http.get<{ status: string; phoneNumber?: string }>(`${this.baseUrl}/tenant/${tenantId}/whatsapp/status`);
  }

  disconnectWhatsApp(tenantId: string) {
    return this.http.delete<{ ok: boolean }>(`${this.baseUrl}/tenant/${tenantId}/whatsapp/disconnect`);
  }

  // Knowledge Base
  uploadKnowledgeDoc(tenantId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ document: any }>(`${this.baseUrl}/tenant/${tenantId}/knowledge/upload`, formData);
  }

  getKnowledgeDocs(tenantId: string) {
    return this.http.get<{ documents: any[] }>(`${this.baseUrl}/tenant/${tenantId}/knowledge`);
  }

  deleteKnowledgeDoc(tenantId: string, docId: string) {
    return this.http.delete<{ ok: boolean }>(`${this.baseUrl}/tenant/${tenantId}/knowledge/${docId}`);
  }

  testKnowledgeSearch(tenantId: string, query: string) {
    return this.http.post<{ chunks: { id: string; content: string; similarity: number }[] }>(
      `${this.baseUrl}/tenant/${tenantId}/knowledge/test-search`,
      { query },
    );
  }
}
