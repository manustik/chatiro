import { Component, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { LucideAngularModule, Users, UserPlus, Calendar, Mail, Phone, ChevronDown } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

@Component({
  selector: 'app-contacts',
  imports: [DatePipe, LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>Contactos</h1>
          <p class="subtitle">Leads y citas capturadas por tu bot</p>
        </div>
        <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
      </div>

      @if (tenant()) {
        <!-- Tabs -->
        <div class="tabs">
          <button class="tab" [class.active]="activeTab() === 'leads'" (click)="activeTab.set('leads')">
            <lucide-icon [img]="LeadIcon" [size]="16"></lucide-icon>
            Leads
            @if (leadCounts()['total']) {
              <span class="tab-count">{{ leadCounts()['total'] }}</span>
            }
          </button>
          <button class="tab" [class.active]="activeTab() === 'appointments'" (click)="activeTab.set('appointments')">
            <lucide-icon [img]="CalendarIcon" [size]="16"></lucide-icon>
            Citas
            @if (appointmentCounts()['total']) {
              <span class="tab-count">{{ appointmentCounts()['total'] }}</span>
            }
          </button>
        </div>

        @switch (activeTab()) {
          @case ('leads') {
            <!-- Lead status filters -->
            <div class="filters">
              @for (f of leadFilters; track f.value) {
                <button
                  class="filter-chip"
                  [class.active]="leadFilter() === f.value"
                  (click)="leadFilter.set(f.value); loadLeads()"
                >
                  {{ f.label }}
                  @if (f.value === '' && leadCounts()['total']) {
                    ({{ leadCounts()['total'] }})
                  } @else if (f.value && leadCounts()[f.value]) {
                    ({{ leadCounts()[f.value] }})
                  }
                </button>
              }
            </div>

            @if (loadingLeads()) {
              <div class="loading-state">
                <div class="loading-spinner"></div>
              </div>
            } @else if (leads().length) {
              <div class="card-list">
                @for (lead of leads(); track lead.id) {
                  <div class="glass-card item-card">
                    <div class="item-header">
                      <div class="item-avatar lead">
                        <lucide-icon [img]="LeadIcon" [size]="18"></lucide-icon>
                      </div>
                      <div class="item-info">
                        <span class="item-name">{{ lead.name || 'Sin nombre' }}</span>
                        <span class="item-date">{{ lead.createdAt | date:'d MMM y, HH:mm' }}</span>
                      </div>
                      <div class="status-select-wrapper">
                        <select
                          class="status-select"
                          [class]="'status-' + lead.status"
                          [value]="lead.status"
                          (change)="updateLeadStatus(lead.id, $event)"
                        >
                          <option value="new">Nuevo</option>
                          <option value="contacted">Contactado</option>
                          <option value="converted">Convertido</option>
                        </select>
                        <lucide-icon [img]="ChevronIcon" [size]="12" class="select-chevron"></lucide-icon>
                      </div>
                    </div>
                    <div class="item-details">
                      @if (lead.email) {
                        <span class="detail">
                          <lucide-icon [img]="MailIcon" [size]="14"></lucide-icon>
                          {{ lead.email }}
                        </span>
                      }
                      @if (lead.phone) {
                        <span class="detail">
                          <lucide-icon [img]="PhoneIcon" [size]="14"></lucide-icon>
                          {{ lead.phone }}
                        </span>
                      }
                      @if (lead.interest) {
                        <span class="detail interest">{{ lead.interest }}</span>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="glass-card empty">
                <lucide-icon [img]="LeadIcon" [size]="32"></lucide-icon>
                <p>No hay leads todavia. Cuando un cliente deje sus datos a traves del bot, apareceran aqui.</p>
              </div>
            }
          }

          @case ('appointments') {
            <!-- Appointment status filters -->
            <div class="filters">
              @for (f of appointmentFilters; track f.value) {
                <button
                  class="filter-chip"
                  [class.active]="appointmentFilter() === f.value"
                  (click)="appointmentFilter.set(f.value); loadAppointments()"
                >
                  {{ f.label }}
                  @if (f.value === '' && appointmentCounts()['total']) {
                    ({{ appointmentCounts()['total'] }})
                  } @else if (f.value && appointmentCounts()[f.value]) {
                    ({{ appointmentCounts()[f.value] }})
                  }
                </button>
              }
            </div>

            @if (loadingAppointments()) {
              <div class="loading-state">
                <div class="loading-spinner"></div>
              </div>
            } @else if (appointments().length) {
              <div class="card-list">
                @for (apt of appointments(); track apt.id) {
                  <div class="glass-card item-card">
                    <div class="item-header">
                      <div class="item-avatar appointment">
                        <lucide-icon [img]="CalendarIcon" [size]="18"></lucide-icon>
                      </div>
                      <div class="item-info">
                        <span class="item-name">{{ apt.name }}</span>
                        <span class="item-date">{{ apt.createdAt | date:'d MMM y, HH:mm' }}</span>
                      </div>
                      <div class="status-select-wrapper">
                        <select
                          class="status-select"
                          [class]="'status-' + apt.status"
                          [value]="apt.status"
                          (change)="updateAppointmentStatus(apt.id, $event)"
                        >
                          <option value="pending">Pendiente</option>
                          <option value="confirmed">Confirmada</option>
                          <option value="cancelled">Cancelada</option>
                        </select>
                        <lucide-icon [img]="ChevronIcon" [size]="12" class="select-chevron"></lucide-icon>
                      </div>
                    </div>
                    <div class="item-details">
                      @if (apt.date || apt.time) {
                        <span class="detail">
                          <lucide-icon [img]="CalendarIcon" [size]="14"></lucide-icon>
                          {{ apt.date || '' }} {{ apt.time || '' }}
                        </span>
                      }
                      @if (apt.service) {
                        <span class="detail interest">{{ apt.service }}</span>
                      }
                      @if (apt.phone) {
                        <span class="detail">
                          <lucide-icon [img]="PhoneIcon" [size]="14"></lucide-icon>
                          {{ apt.phone }}
                        </span>
                      }
                      @if (apt.notes) {
                        <span class="detail notes">{{ apt.notes }}</span>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="glass-card empty">
                <lucide-icon [img]="CalendarIcon" [size]="32"></lucide-icon>
                <p>No hay citas todavia. Cuando un cliente solicite una cita a traves del bot, aparecera aqui.</p>
              </div>
            }
          }
        }
      } @else {
        <div class="loading-state">
          <div class="loading-spinner"></div>
        </div>
      }
    </div>
  `,
  styles: `
    .page { width: 100%; }

    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      margin-bottom: 24px;
    }

    h1 { margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { margin: 6px 0 0; color: var(--text-secondary); font-size: 15px; }

    .tabs {
      display: flex;
      gap: 4px;
      margin-bottom: 20px;
      border-bottom: 1px solid var(--border-glass);
      padding-bottom: 0;
    }

    .tab {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px;
      border: none;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      margin-bottom: -1px;

      &:hover { color: var(--text-primary); }
      &.active {
        color: var(--accent-light);
        border-bottom-color: var(--accent-light);
      }
    }

    .tab-count {
      padding: 2px 8px;
      border-radius: 100px;
      background: var(--accent-glow);
      color: var(--accent-light);
      font-size: 11px;
      font-weight: 700;
    }

    .filters {
      display: flex;
      gap: 8px;
      margin-bottom: 20px;
      flex-wrap: wrap;
    }

    .filter-chip {
      padding: 7px 16px;
      border: 1px solid var(--border-glass);
      border-radius: 100px;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover { border-color: var(--accent); color: var(--text-primary); }
      &.active {
        border-color: var(--accent);
        background: var(--accent-glow);
        color: var(--accent-light);
        font-weight: 600;
      }
    }

    .card-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .item-card { padding: 20px 24px; }

    .item-header {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .item-avatar {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      &.lead { background: var(--accent-glow); color: var(--accent-light); }
      &.appointment { background: var(--success-glow); color: var(--success); }
    }

    .item-info { flex: 1; min-width: 0; }

    .item-name {
      display: block;
      font-size: 15px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .item-date {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .status-select-wrapper {
      position: relative;
      flex-shrink: 0;
    }

    .status-select {
      appearance: none;
      padding: 6px 28px 6px 12px;
      border-radius: 100px;
      border: 1px solid var(--border-glass);
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      outline: none;

      &.status-new, &.status-pending { border-color: rgba(253, 203, 110, 0.3); color: var(--warning); }
      &.status-contacted, &.status-confirmed { border-color: rgba(0, 210, 160, 0.3); color: var(--success); }
      &.status-converted { border-color: rgba(108, 92, 231, 0.3); color: var(--accent-light); }
      &.status-cancelled { border-color: rgba(255, 107, 107, 0.3); color: var(--danger); }
    }

    .select-chevron {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
      pointer-events: none;
    }

    .item-details {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border-glass);
    }

    .detail {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .interest {
      padding: 3px 10px;
      border-radius: 100px;
      background: var(--accent-glow);
      color: var(--accent-light);
      font-size: 12px;
      font-weight: 500;
    }

    .notes {
      font-style: italic;
      color: var(--text-muted);
    }

    .empty {
      padding: 48px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      color: var(--text-muted);

      p { margin: 0; max-width: 360px; font-size: 14px; line-height: 1.6; }
    }

    .loading-state {
      display: flex;
      justify-content: center;
      padding: 48px;
    }

    .loading-spinner {
      width: 36px; height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `,
})
export class ContactsComponent {
  private api = inject(ApiService);

  tenant = signal<any>(null);
  activeTab = signal<'leads' | 'appointments'>('leads');

  leads = signal<any[]>([]);
  appointments = signal<any[]>([]);
  loadingLeads = signal(false);
  loadingAppointments = signal(false);
  leadFilter = signal('');
  appointmentFilter = signal('');
  leadCounts = signal<Record<string, number>>({ total: 0 });
  appointmentCounts = signal<Record<string, number>>({ total: 0 });

  LeadIcon = UserPlus;
  CalendarIcon = Calendar;
  MailIcon = Mail;
  PhoneIcon = Phone;
  ChevronIcon = ChevronDown;

  leadFilters = [
    { value: '', label: 'Todos' },
    { value: 'new', label: 'Nuevos' },
    { value: 'contacted', label: 'Contactados' },
    { value: 'converted', label: 'Convertidos' },
  ];

  appointmentFilters = [
    { value: '', label: 'Todas' },
    { value: 'pending', label: 'Pendientes' },
    { value: 'confirmed', label: 'Confirmadas' },
    { value: 'cancelled', label: 'Canceladas' },
  ];

  onBotChanged(t: any) {
    this.tenant.set(t);
    this.loadLeads();
    this.loadAppointments();
  }

  loadLeads() {
    const t = this.tenant();
    if (!t) return;
    this.loadingLeads.set(true);
    this.api.getLeads(t.id, this.leadFilter() || undefined).subscribe({
      next: (res) => {
        this.leads.set(res.leads);
        const total = Object.values(res.counts).reduce((a, b) => a + b, 0);
        this.leadCounts.set({ ...res.counts, total });
        this.loadingLeads.set(false);
      },
      error: () => this.loadingLeads.set(false),
    });
  }

  loadAppointments() {
    const t = this.tenant();
    if (!t) return;
    this.loadingAppointments.set(true);
    this.api.getAppointments(t.id, this.appointmentFilter() || undefined).subscribe({
      next: (res) => {
        this.appointments.set(res.appointments);
        const total = Object.values(res.counts).reduce((a, b) => a + b, 0);
        this.appointmentCounts.set({ ...res.counts, total });
        this.loadingAppointments.set(false);
      },
      error: () => this.loadingAppointments.set(false),
    });
  }

  updateLeadStatus(leadId: string, event: Event) {
    const status = (event.target as HTMLSelectElement).value;
    const t = this.tenant();
    if (!t) return;
    this.api.updateLead(t.id, leadId, { status }).subscribe({
      next: (res) => {
        this.leads.update((list) =>
          list.map((l) => (l.id === leadId ? res.lead : l)),
        );
      },
    });
  }

  updateAppointmentStatus(appointmentId: string, event: Event) {
    const status = (event.target as HTMLSelectElement).value;
    const t = this.tenant();
    if (!t) return;
    this.api.updateAppointment(t.id, appointmentId, { status }).subscribe({
      next: (res) => {
        this.appointments.update((list) =>
          list.map((a) => (a.id === appointmentId ? res.appointment : a)),
        );
      },
    });
  }
}
