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

  getSectorTemplates() {
    return this.http.get<{ templates: any[] }>(`${this.baseUrl}/tenant/sector-templates`);
  }

  applyTemplate(tenantId: string, sector: string) {
    return this.http.post<{ tenant: any }>(`${this.baseUrl}/tenant/${tenantId}/apply-template`, { sector });
  }

  checkSlug(slug: string) {
    return this.http.get<{ slug: string; available: boolean }>(`${this.baseUrl}/tenant/slug/check`, {
      params: { slug },
    });
  }

  deleteTenant(tenantId: string) {
    return this.http.delete<{ ok: boolean }>(`${this.baseUrl}/tenant/${tenantId}`);
  }

  // WhatsApp (Cloud API)
  connectWhatsApp(tenantId: string, code: string) {
    return this.http.post<{ phoneNumber: string; wabaId: string; phoneNumberId: string }>(
      `${this.baseUrl}/tenant/${tenantId}/whatsapp/connect`,
      { code },
    );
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

  // CRM
  getLeads(tenantId: string, status?: string) {
    const params: any = {};
    if (status) params.status = status;
    return this.http.get<{ leads: any[]; counts: Record<string, number> }>(
      `${this.baseUrl}/tenant/${tenantId}/crm/leads`,
      { params },
    );
  }

  updateLead(tenantId: string, leadId: string, data: { status: string }) {
    return this.http.patch<{ lead: any }>(
      `${this.baseUrl}/tenant/${tenantId}/crm/leads/${leadId}`,
      data,
    );
  }

  getAppointments(tenantId: string, status?: string) {
    const params: any = {};
    if (status) params.status = status;
    return this.http.get<{ appointments: any[]; counts: Record<string, number> }>(
      `${this.baseUrl}/tenant/${tenantId}/crm/appointments`,
      { params },
    );
  }

  updateAppointment(tenantId: string, appointmentId: string, data: { status: string }) {
    return this.http.patch<{ appointment: any }>(
      `${this.baseUrl}/tenant/${tenantId}/crm/appointments/${appointmentId}`,
      data,
    );
  }

  // Inbox
  getConversations(tenantId: string, status?: string, search?: string) {
    const params: any = {};
    if (status) params.status = status;
    if (search) params.search = search;
    return this.http.get<{ conversations: any[] }>(
      `${this.baseUrl}/tenant/${tenantId}/inbox/conversations`,
      { params },
    );
  }

  getMessages(tenantId: string, conversationId: string, cursor?: string) {
    const params: any = {};
    if (cursor) params.cursor = cursor;
    return this.http.get<{ messages: any[]; nextCursor: string | null; conversation: any }>(
      `${this.baseUrl}/tenant/${tenantId}/inbox/conversations/${conversationId}/messages`,
      { params },
    );
  }

  sendInboxMessage(tenantId: string, conversationId: string, message: string) {
    return this.http.post<{ message: any }>(
      `${this.baseUrl}/tenant/${tenantId}/inbox/conversations/${conversationId}/send`,
      { message },
    );
  }

  toggleBot(tenantId: string, conversationId: string, botActive: boolean) {
    return this.http.patch<{ conversation: any }>(
      `${this.baseUrl}/tenant/${tenantId}/inbox/conversations/${conversationId}/toggle-bot`,
      { botActive },
    );
  }

  updateConversationStatus(tenantId: string, conversationId: string, status: string) {
    return this.http.patch<{ conversation: any }>(
      `${this.baseUrl}/tenant/${tenantId}/inbox/conversations/${conversationId}/status`,
      { status },
    );
  }

  // Contacts
  getContacts(tenantId: string, search?: string) {
    const params: any = {};
    if (search) params.search = search;
    return this.http.get<{ contacts: any[]; total: number }>(
      `${this.baseUrl}/tenant/${tenantId}/crm/contacts`,
      { params },
    );
  }

  // Billing
  getBillingStatus(tenantId: string) {
    return this.http.get<{ configured: boolean; plan?: string; subscription?: any }>(
      `${this.baseUrl}/billing/status/${tenantId}`,
    );
  }

  createCheckoutSession(tenantId: string, plan: string) {
    return this.http.post<{ url: string }>(
      `${this.baseUrl}/billing/checkout`,
      { tenantId, plan },
    );
  }

  createPortalSession(tenantId: string) {
    return this.http.post<{ url: string }>(
      `${this.baseUrl}/billing/portal`,
      { tenantId },
    );
  }

  // Campaigns
  getCampaigns(tenantId: string) {
    return this.http.get<{ campaigns: any[] }>(
      `${this.baseUrl}/tenant/${tenantId}/campaigns`,
    );
  }

  createCampaign(tenantId: string, data: { name: string; message: string }) {
    return this.http.post<{ campaign: any }>(
      `${this.baseUrl}/tenant/${tenantId}/campaigns`,
      data,
    );
  }

  getCampaignDetail(tenantId: string, campaignId: string) {
    return this.http.get<{ campaign: any }>(
      `${this.baseUrl}/tenant/${tenantId}/campaigns/${campaignId}`,
    );
  }

  sendCampaign(tenantId: string, campaignId: string) {
    return this.http.post<{ campaign: any }>(
      `${this.baseUrl}/tenant/${tenantId}/campaigns/${campaignId}/send`,
      {},
    );
  }

  deleteCampaign(tenantId: string, campaignId: string) {
    return this.http.delete<{ ok: boolean }>(
      `${this.baseUrl}/tenant/${tenantId}/campaigns/${campaignId}`,
    );
  }

  // Automations
  getAutomations(tenantId: string) {
    return this.http.get<{ automations: any[] }>(
      `${this.baseUrl}/tenant/${tenantId}/automations`,
    );
  }

  createAutomation(tenantId: string, data: any) {
    return this.http.post<{ automation: any }>(
      `${this.baseUrl}/tenant/${tenantId}/automations`,
      data,
    );
  }

  updateAutomation(tenantId: string, automationId: string, data: any) {
    return this.http.patch<{ automation: any }>(
      `${this.baseUrl}/tenant/${tenantId}/automations/${automationId}`,
      data,
    );
  }

  deleteAutomation(tenantId: string, automationId: string) {
    return this.http.delete<{ ok: boolean }>(
      `${this.baseUrl}/tenant/${tenantId}/automations/${automationId}`,
    );
  }

  // Analytics
  getAnalytics(tenantId: string, days = 30) {
    return this.http.get<{
      totalMessages: number;
      incoming: number;
      outgoing: number;
      aiResponses: number;
      uniqueContacts: number;
      messagesPerDay: { date: string; incoming: number; outgoing: number }[];
      topTools: { name: string; count: number }[];
      topIntents: { name: string; count: number }[];
    }>(`${this.baseUrl}/tenant/${tenantId}/analytics/overview`, {
      params: { days: days.toString() },
    });
  }
}
