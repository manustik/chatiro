import { Component, inject, signal, output, OnInit, ElementRef, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Bot, ChevronDown, Plus, Check, Loader2, X } from 'lucide-angular';
import { ApiService } from '../services/api.service';
import { TenantService } from '../services/tenant.service';

@Component({
  selector: 'app-bot-switcher',
  imports: [FormsModule, LucideAngularModule],
  template: `
    <div class="switcher-wrapper">
      <button class="switcher-btn" (click)="togglePanel()" [class.open]="showPanel()">
        <lucide-icon [img]="BotIcon" [size]="18"></lucide-icon>
        <span class="bot-name">{{ selectedName() }}</span>
        <lucide-icon [img]="ChevronIcon" [size]="16" class="chevron"></lucide-icon>
      </button>

      @if (showPanel()) {
        <div class="panel">
          <div class="panel-header">Tus bots</div>

          <div class="bot-list">
            @for (t of tenants(); track t.id) {
              <button
                class="bot-item"
                [class.active]="t.id === selectedId()"
                (click)="select(t)"
              >
                <div class="bot-avatar" [class.active]="t.id === selectedId()">
                  <lucide-icon [img]="BotIcon" [size]="18"></lucide-icon>
                </div>
                <div class="bot-details">
                  <span class="bot-item-name">{{ t.botName || t.name }}</span>
                  <span class="bot-item-slug">{{ t.slug }}</span>
                </div>
                @if (t.id === selectedId()) {
                  <lucide-icon [img]="CheckIcon" [size]="16" class="check-icon"></lucide-icon>
                }
              </button>
            }
          </div>

          <div class="panel-divider"></div>

          <button class="add-bot-btn" (click)="openCreateModal()">
            <lucide-icon [img]="PlusIcon" [size]="16"></lucide-icon>
            Crear nuevo bot
          </button>
        </div>
      }
    </div>

    <!-- Create Bot Modal -->
    @if (showModal()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Crear nuevo bot</h3>
            <button class="modal-close" (click)="closeModal()">
              <lucide-icon [img]="CloseIcon" [size]="18"></lucide-icon>
            </button>
          </div>

          <div class="modal-body">
            <div class="form-field">
              <label>Nombre del bot</label>
              <input
                type="text"
                class="input"
                [(ngModel)]="newBotName"
                placeholder="Ej: Asistente de Mi Tienda"
                (input)="generateSlug()"
                #nameInput
              >
            </div>
            <div class="form-field">
              <label>Slug</label>
              <input
                type="text"
                class="input input-slug"
                [(ngModel)]="newBotSlug"
                placeholder="mi-tienda"
              >
              <span class="hint">Identificador unico, solo letras, numeros y guiones</span>
            </div>

            @if (createError()) {
              <p class="create-error">{{ createError() }}</p>
            }
          </div>

          <div class="modal-footer">
            <button class="btn-cancel" (click)="closeModal()">Cancelar</button>
            <button
              class="btn-create"
              (click)="createBot()"
              [disabled]="creating() || !newBotName.trim() || !newBotSlug.trim()"
            >
              @if (creating()) {
                <lucide-icon [img]="LoaderIcon" [size]="14" class="spin"></lucide-icon>
              } @else {
                <lucide-icon [img]="PlusIcon" [size]="14"></lucide-icon>
              }
              Crear bot
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .switcher-wrapper {
      position: relative;
    }

    .switcher-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 16px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: var(--bg-glass);
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;

      &:hover, &.open {
        border-color: var(--accent);
        background: var(--accent-glow);
      }

      .chevron {
        color: var(--text-muted);
        transition: transform 0.2s ease;
      }

      &.open .chevron {
        transform: rotate(180deg);
      }
    }

    .bot-name {
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 320px;
      background: var(--bg-secondary, #1a1a2e);
      border: 1px solid var(--border-glass);
      border-radius: var(--radius);
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.4);
      z-index: 100;
      overflow: hidden;
      animation: slideDown 0.15s ease;
    }

    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .panel-header {
      padding: 16px 20px 12px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: var(--text-muted);
    }

    .bot-list {
      padding: 0 8px;
      max-height: 240px;
      overflow-y: auto;
    }

    .bot-item {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 10px 12px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      cursor: pointer;
      transition: background 0.15s ease;
      text-align: left;

      &:hover { background: rgba(255, 255, 255, 0.06); }
      &.active { background: var(--accent-glow); }
    }

    .bot-avatar {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-muted);
      flex-shrink: 0;

      &.active {
        background: var(--accent-glow);
        color: var(--accent-light);
      }
    }

    .bot-details {
      flex: 1;
      min-width: 0;
    }

    .bot-item-name {
      display: block;
      font-weight: 600;
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bot-item-slug {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 1px;
    }

    .check-icon {
      color: var(--accent-light);
      flex-shrink: 0;
    }

    .panel-divider {
      height: 1px;
      background: var(--border-glass);
      margin: 8px 0;
    }

    .add-bot-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 14px 20px;
      border: none;
      background: transparent;
      color: var(--accent-light);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s ease;

      &:hover { background: rgba(255, 255, 255, 0.04); }
    }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      animation: fadeIn 0.15s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }

    .modal {
      width: 400px;
      max-width: calc(100vw - 32px);
      background: var(--bg-secondary, #1a1a2e);
      border: 1px solid var(--border-glass);
      border-radius: var(--radius);
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5);
      animation: modalIn 0.2s ease;
    }

    @keyframes modalIn {
      from { opacity: 0; transform: scale(0.95) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 24px 0;
    }

    .modal-header h3 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
    }

    .modal-close {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: none;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        background: rgba(255, 255, 255, 0.08);
        color: var(--text-primary);
      }
    }

    .modal-body {
      padding: 20px 24px;
    }

    .form-field {
      margin-bottom: 16px;

      &:last-of-type {
        margin-bottom: 0;
      }
    }

    label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: 6px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .input {
      width: 100%;
      padding: 11px 14px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.03);
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      box-sizing: border-box;
      outline: none;
      transition: border-color 0.2s ease;

      &:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-glow);
      }

      &::placeholder { color: var(--text-muted); }
    }

    .input-slug {
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      font-size: 13px;
    }

    .hint {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 6px;
    }

    .create-error {
      margin: 12px 0 0;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      background: var(--danger-glow);
      border: 1px solid rgba(255, 107, 107, 0.2);
      font-size: 13px;
      color: var(--danger);
    }

    .modal-footer {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
      padding: 0 24px 20px;
    }

    .btn-cancel {
      padding: 10px 20px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font);
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover {
        border-color: var(--border-glass-hover);
        color: var(--text-primary);
      }
    }

    .btn-create {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 24px;
      border: none;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;

      &:hover:not(:disabled) {
        background: var(--accent-light);
        transform: translateY(-1px);
        box-shadow: 0 4px 20px var(--accent-glow);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    }

    .spin {
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `,
})
export class BotSwitcherComponent implements OnInit {
  private api = inject(ApiService);
  private tenantService = inject(TenantService);
  private elRef = inject(ElementRef);
  private route = inject(ActivatedRoute);

  botChanged = output<any>();

  tenants = signal<any[]>([]);
  selectedId = signal<string | null>(null);
  showPanel = signal(false);
  showModal = signal(false);
  creating = signal(false);
  createError = signal('');

  BotIcon = Bot;
  ChevronIcon = ChevronDown;
  PlusIcon = Plus;
  CheckIcon = Check;
  LoaderIcon = Loader2;
  CloseIcon = X;

  newBotName = '';
  newBotSlug = '';

  selectedName = signal('Seleccionar bot');

  async ngOnInit() {
    await this.tenantService.loadTenant();
    this.tenants.set(this.tenantService.tenants());

    // If a bot query param is present, select that bot
    const botId = this.route.snapshot.queryParamMap.get('bot');
    if (botId) {
      const match = this.tenants().find((t) => t.id === botId);
      if (match) {
        this.tenantService.selectTenant(match.id);
      }
    }

    const selected = this.tenantService.selectedTenant();
    if (selected) {
      this.selectedId.set(selected.id);
      this.selectedName.set(selected.botName || selected.name);
      this.botChanged.emit(selected);
    }

    // If newBot query param is present, open the create modal
    if (this.route.snapshot.queryParamMap.has('newBot')) {
      this.showModal.set(true);
    }
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event) {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.showPanel.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.showModal()) {
      this.closeModal();
    } else if (this.showPanel()) {
      this.showPanel.set(false);
    }
  }

  togglePanel() {
    this.showPanel.update((v) => !v);
  }

  select(t: any) {
    this.tenantService.selectTenant(t.id);
    this.selectedId.set(t.id);
    this.selectedName.set(t.botName || t.name);
    this.showPanel.set(false);
    this.botChanged.emit(t);
  }

  openCreateModal() {
    this.showPanel.set(false);
    this.newBotName = '';
    this.newBotSlug = '';
    this.createError.set('');
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.newBotName = '';
    this.newBotSlug = '';
    this.createError.set('');
  }

  generateSlug() {
    this.newBotSlug = this.newBotName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  createBot() {
    const name = this.newBotName.trim();
    const slug = this.newBotSlug.trim();
    if (!name || !slug) return;

    this.creating.set(true);
    this.createError.set('');

    this.api.createTenant({ name, slug }).subscribe({
      next: async (res) => {
        this.creating.set(false);
        this.closeModal();

        // Reload tenants and select the new one
        await this.tenantService.reload();
        this.tenants.set(this.tenantService.tenants());
        this.select(res.tenant);
      },
      error: (err) => {
        this.creating.set(false);
        this.createError.set(
          err.error?.message || 'No se pudo crear el bot',
        );
      },
    });
  }
}
