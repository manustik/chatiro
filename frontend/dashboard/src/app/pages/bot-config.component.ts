import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { LucideAngularModule, Save, Upload, Trash2, FileText, Search, Wand2 } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

interface KnowledgeDoc {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  chunksCount: number;
  status: string;
  errorMsg?: string;
  createdAt: string;
}

interface SearchResult {
  content: string;
  similarity: number;
}

@Component({
  selector: 'app-bot-config',
  imports: [FormsModule, MatSnackBarModule, LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1>Configurar Bot</h1>
          <p class="subtitle">Personaliza como se comporta tu asistente virtual</p>
        </div>
        <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
      </div>

      @if (tenant()) {
        <div class="two-col">
          <!-- Left: Bot Config -->
          <div class="col">
            <h2 class="section-title">Perfil del bot</h2>

            <!-- Sector template selector -->
            <div class="glass-card template-card">
              <div class="template-row">
                <div class="template-info">
                  <lucide-icon [img]="WandIcon" [size]="18"></lucide-icon>
                  <span>Usar plantilla de sector</span>
                </div>
                <div class="template-controls">
                  <select
                    class="input template-select"
                    [(ngModel)]="selectedSector"
                    [disabled]="applyingTemplate()"
                  >
                    <option value="">Seleccionar sector...</option>
                    @for (tpl of sectorTemplates(); track tpl.sector) {
                      <option [value]="tpl.sector">{{ tpl.label }}</option>
                    }
                  </select>
                  <button
                    class="btn-primary btn-template"
                    (click)="applyTemplate()"
                    [disabled]="!selectedSector || applyingTemplate()"
                  >
                    @if (applyingTemplate()) {
                      <div class="btn-spinner"></div>
                      Aplicando...
                    } @else {
                      Aplicar
                    }
                  </button>
                </div>
              </div>
            </div>

            <div class="glass-card config-card">
              <form (ngSubmit)="save()">
                <div class="form-group">
                  <label>Nombre del bot</label>
                  <input type="text" [(ngModel)]="config.botName" name="botName" class="input"
                    placeholder="Ej: Asistente de Mi Tienda">
                </div>
                <div class="form-group">
                  <label>Mensaje de bienvenida</label>
                  <textarea [(ngModel)]="config.welcomeMessage" name="welcomeMessage" class="input textarea" rows="3"
                    placeholder="Ej: Hola! Soy el asistente virtual. En que puedo ayudarte?"></textarea>
                </div>
                <div class="form-group">
                  <label>Descripcion del negocio</label>
                  <textarea [(ngModel)]="config.businessDescription" name="businessDescription" class="input textarea" rows="3"
                    placeholder="Describe tu negocio para que el bot entienda el contexto..."></textarea>
                </div>
                <div class="form-group">
                  <label>Sector</label>
                  <input type="text" [(ngModel)]="config.sector" name="sector" class="input"
                    placeholder="Ej: Restaurante, Clinica, Tienda online...">
                </div>
                <button type="submit" class="btn-primary" [disabled]="saving()">
                  @if (saving()) {
                    <div class="btn-spinner"></div>
                    Guardando...
                  } @else {
                    <lucide-icon [img]="SaveIcon" [size]="16"></lucide-icon>
                    Guardar configuracion
                  }
                </button>
              </form>
            </div>
          </div>

          <!-- Right: Knowledge Base -->
          <div class="col">
            <h2 class="section-title">
              Base de conocimiento
              @if (maxDocs() > 0) {
                <span class="doc-counter" [class.limit-reached]="documents().length >= maxDocs()">
                  {{ documents().length }}/{{ maxDocs() }} documentos
                </span>
              }
            </h2>
            <div class="glass-card config-card">
              <!-- Upload zone -->
              <div
                class="upload-zone"
                [class.drag-over]="isDragOver()"
                [class.disabled]="isDocLimitReached()"
                (dragover)="onDragOver($event)"
                (dragleave)="isDragOver.set(false)"
                (drop)="onDrop($event)"
                (click)="!isDocLimitReached() && fileInput.click()"
              >
                <input
                  #fileInput
                  type="file"
                  accept=".pdf,.txt,.md"
                  (change)="onFileSelected($event)"
                  hidden
                >
                @if (uploading()) {
                  <div class="btn-spinner upload-spinner"></div>
                  <span>Subiendo documento...</span>
                } @else if (isDocLimitReached()) {
                  <lucide-icon [img]="UploadIcon" [size]="24"></lucide-icon>
                  <span>Limite de documentos alcanzado</span>
                  <span class="hint">Elimina un documento o mejora tu plan</span>
                } @else {
                  <lucide-icon [img]="UploadIcon" [size]="24"></lucide-icon>
                  <span>Arrastra un archivo o haz clic para seleccionar</span>
                  <span class="hint">PDF, TXT o MD — maximo 10 MB</span>
                }
              </div>

              <!-- Documents list -->
              @if (documents().length) {
                <div class="docs-list">
                  @for (doc of documents(); track doc.id) {
                    <div class="doc-item">
                      <div class="doc-icon">
                        <lucide-icon [img]="FileIcon" [size]="18"></lucide-icon>
                      </div>
                      <div class="doc-info">
                        <span class="doc-name">{{ doc.fileName }}</span>
                        <span class="doc-meta">
                          {{ formatSize(doc.fileSize) }}
                          @if (doc.status === 'ready') {
                            · {{ doc.chunksCount }} fragmentos indexados
                          }
                        </span>
                      </div>
                      <div class="doc-status">
                        @if (doc.status === 'processing') {
                          <div class="status-processing">
                            <div class="mini-spinner"></div>
                            <span class="status-badge processing">Procesando...</span>
                          </div>
                        } @else if (doc.status === 'ready') {
                          <span class="status-badge ready">Indexado</span>
                        } @else if (doc.status === 'error') {
                          <span class="status-badge error" [title]="doc.errorMsg || ''">Error</span>
                        }
                      </div>
                      <button class="btn-icon" (click)="deleteDoc(doc.id)" title="Eliminar documento">
                        <lucide-icon [img]="TrashIcon" [size]="16"></lucide-icon>
                      </button>
                    </div>
                  }
                </div>
              } @else if (!uploading()) {
                <p class="empty-state">Aun no has subido documentos.</p>
              }
            </div>
          </div>
        </div>

        <!-- Test Search (full width) -->
        @if (documents().length) {
          <div class="full-width-section">
            <h2 class="section-title">Probar busqueda</h2>
            <p class="subtitle">Escribe una pregunta como lo haria un cliente para verificar que el bot encuentra la respuesta. Cada busqueda consume 1 mensaje.</p>

            <div class="glass-card config-card">
              <div class="search-box">
                <input
                  type="text"
                  class="input"
                  [(ngModel)]="searchQuery"
                  placeholder="Ej: cuanto cuesta el plan starter?"
                  (keydown.enter)="testSearch()"
                >
                <button
                  class="btn-primary btn-search"
                  (click)="testSearch()"
                  [disabled]="searching() || !searchQuery.trim()"
                >
                  @if (searching()) {
                    <div class="btn-spinner"></div>
                  } @else {
                    <lucide-icon [img]="SearchIcon" [size]="16"></lucide-icon>
                  }
                  Buscar
                </button>
              </div>

              @if (searchResults().length) {
                <div class="search-results">
                  <label>Fragmentos encontrados ({{ searchResults().length }})</label>
                  <div class="results-grid">
                    @for (result of searchResults(); track $index) {
                      <div class="result-item">
                        <div class="result-header">
                          <span class="result-rank">#{{ $index + 1 }}</span>
                          <span class="result-similarity" [class]="getSimilarityClass(result.similarity)">
                            {{ (result.similarity * 100).toFixed(0) }}% relevancia
                          </span>
                        </div>
                        <p class="result-content">{{ truncateContent(result.content) }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @if (searchEmpty()) {
                <p class="empty-state">No se encontraron resultados para esa busqueda.</p>
              }
            </div>
          </div>
        }
      } @else {
        <div class="loading-state">
          <div class="loading-spinner"></div>
          <p>Cargando...</p>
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

    h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    h2.section-title {
      margin: 0 0 16px;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.3px;
      display: flex;
      align-items: center;
    }

    .doc-counter {
      font-size: 12px;
      font-weight: 600;
      padding: 2px 10px;
      border-radius: 100px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--text-muted);
      margin-left: 8px;

      &.limit-reached {
        background: rgba(255, 107, 107, 0.12);
        color: var(--danger);
      }
    }

    .upload-zone.disabled {
      opacity: 0.5;
      cursor: not-allowed;
      border-color: rgba(255, 107, 107, 0.3);

      &:hover { border-color: rgba(255, 107, 107, 0.3); background: transparent; }
    }

    .subtitle {
      margin: 6px 0 24px;
      color: var(--text-secondary);
      font-size: 15px;
    }

    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 32px;
      align-items: start;
    }

    @media (max-width: 900px) {
      .two-col {
        grid-template-columns: 1fr;
      }
    }

    .full-width-section {
      margin-top: 32px;
    }

    .template-card {
      padding: 16px 20px;
      margin-bottom: 16px;
      border: 1px dashed var(--border-glass);
    }

    .template-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }

    .template-info {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 600;
      color: var(--text-secondary);
      white-space: nowrap;
    }

    .template-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      justify-content: flex-end;
    }

    .template-select {
      max-width: 240px;
      min-width: 180px;
    }

    .btn-template {
      margin-top: 0;
      padding: 10px 20px;
      font-size: 13px;
      white-space: nowrap;
    }

    .config-card {
      padding: 28px;
    }

    .form-group {
      margin-bottom: 20px;
    }

    label {
      display: block;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: 8px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }

    .input {
      width: 100%;
      padding: 12px 16px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.03);
      color: var(--text-primary);
      font-family: var(--font);
      font-size: 14px;
      transition: all 0.2s ease;
      box-sizing: border-box;
      outline: none;

      &:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-glow);
      }

      &::placeholder {
        color: var(--text-muted);
      }
    }

    .textarea {
      resize: vertical;
      line-height: 1.6;
    }

    .hint {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 6px;
    }

    .btn-primary {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 28px;
      border: none;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      font-family: var(--font);
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      margin-top: 8px;

      &:hover:not(:disabled) {
        background: var(--accent-light);
        transform: translateY(-1px);
        box-shadow: 0 4px 20px var(--accent-glow);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .btn-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .upload-spinner {
      width: 24px;
      height: 24px;
      border-color: rgba(255,255,255,0.15);
      border-top-color: var(--accent);
    }

    /* Upload zone */
    .upload-zone {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 32px;
      border: 2px dashed var(--border-glass);
      border-radius: var(--radius-sm);
      cursor: pointer;
      transition: all 0.2s ease;
      color: var(--text-secondary);
      font-size: 14px;

      &:hover, &.drag-over {
        border-color: var(--accent);
        background: rgba(var(--accent-rgb, 99, 102, 241), 0.05);
      }
    }

    /* Documents list */
    .docs-list {
      margin-top: 24px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .doc-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.02);
    }

    .doc-icon {
      color: var(--text-muted);
      flex-shrink: 0;
    }

    .doc-info {
      flex: 1;
      min-width: 0;
    }

    .doc-name {
      display: block;
      font-size: 14px;
      font-weight: 500;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .doc-meta {
      display: block;
      font-size: 12px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .status-processing {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .mini-spinner {
      width: 12px;
      height: 12px;
      border: 2px solid rgba(234, 179, 8, 0.3);
      border-top-color: #eab308;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    .status-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 10px;
      letter-spacing: 0.3px;
      white-space: nowrap;

      &.processing {
        background: rgba(234, 179, 8, 0.15);
        color: #eab308;
      }

      &.ready {
        background: rgba(34, 197, 94, 0.15);
        color: #22c55e;
      }

      &.error {
        background: rgba(239, 68, 68, 0.15);
        color: #ef4444;
      }
    }

    .btn-icon {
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
      transition: all 0.2s ease;
      flex-shrink: 0;

      &:hover {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
      }
    }

    .empty-state {
      text-align: center;
      color: var(--text-muted);
      font-size: 14px;
      margin-top: 16px;
    }

    /* Search */
    .search-box {
      display: flex;
      gap: 8px;
      align-items: stretch;

      .input {
        flex: 1;
      }

      .btn-search {
        margin-top: 0;
        white-space: nowrap;
        flex-shrink: 0;
      }
    }

    .search-results {
      margin-top: 24px;
    }

    .results-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
      gap: 12px;
      margin-top: 12px;
    }

    .result-item {
      padding: 16px;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.02);
    }

    .result-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .result-rank {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-muted);
    }

    .result-similarity {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 10px;

      &.high {
        background: rgba(34, 197, 94, 0.15);
        color: #22c55e;
      }
      &.medium {
        background: rgba(234, 179, 8, 0.15);
        color: #eab308;
      }
      &.low {
        background: rgba(239, 68, 68, 0.15);
        color: #ef4444;
      }
    }

    .result-content {
      font-size: 13px;
      line-height: 1.6;
      color: var(--text-secondary);
      margin: 0;
      white-space: pre-wrap;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 200px;
      gap: 16px;
      color: var(--text-secondary);
    }

    .loading-spinner {
      width: 36px;
      height: 36px;
      border: 3px solid var(--border-glass);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `,
})
export class BotConfigComponent implements OnInit {
  private api = inject(ApiService);
  private snack = inject(MatSnackBar);

  tenant = signal<any>(null);
  saving = signal(false);
  uploading = signal(false);
  isDragOver = signal(false);
  documents = signal<KnowledgeDoc[]>([]);
  searching = signal(false);
  searchResults = signal<SearchResult[]>([]);
  searchEmpty = signal(false);

  SaveIcon = Save;
  UploadIcon = Upload;
  TrashIcon = Trash2;
  FileIcon = FileText;
  SearchIcon = Search;
  WandIcon = Wand2;

  sectorTemplates = signal<any[]>([]);
  selectedSector = '';
  applyingTemplate = signal(false);

  searchQuery = '';

  private static readonly PLAN_MAX_DOCS: Record<string, number> = {
    FREE_TRIAL: 3,
    STARTER: 10,
    PROFESSIONAL: 50,
    ENTERPRISE: -1,
  };

  maxDocs = computed(() => {
    const plan = this.tenant()?.plan || 'FREE_TRIAL';
    return BotConfigComponent.PLAN_MAX_DOCS[plan] ?? 3;
  });

  isDocLimitReached = computed(() => {
    const max = this.maxDocs();
    return max !== -1 && this.documents().length >= max;
  });

  config = {
    botName: '',
    welcomeMessage: '',
    businessDescription: '',
    sector: '',
  };

  ngOnInit() {
    this.api.getSectorTemplates().subscribe({
      next: (res) => this.sectorTemplates.set(res.templates),
    });
  }

  applyTemplate() {
    const t = this.tenant();
    if (!t || !this.selectedSector) return;

    this.applyingTemplate.set(true);
    this.api.applyTemplate(t.id, this.selectedSector).subscribe({
      next: (res) => {
        this.applyingTemplate.set(false);
        this.loadTenantConfig(res.tenant);
        this.snack.open('Plantilla aplicada correctamente', 'OK', { duration: 3000 });
      },
      error: () => {
        this.applyingTemplate.set(false);
        this.snack.open('Error al aplicar plantilla', 'OK', { duration: 3000, panelClass: 'snack-error' });
      },
    });
  }

  onBotChanged(t: any) {
    this.loadTenantConfig(t);
  }

  private loadTenantConfig(t: any) {
    this.tenant.set(t);
    this.config.botName = t.botName || '';
    this.config.welcomeMessage = t.welcomeMessage || '';
    this.config.businessDescription = t.businessDescription || '';
    this.config.sector = t.sector || '';
    this.searchResults.set([]);
    this.searchEmpty.set(false);
    this.searchQuery = '';
    this.loadDocuments();
  }

  save() {
    const t = this.tenant();
    if (!t) return;
    this.saving.set(true);
    this.api.updateTenantConfig(t.id, this.config).subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        this.saving.set(false);
        this.snack.open('Configuracion guardada', 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving.set(false);
        this.snack.open('Error al guardar', 'OK', { duration: 3000, panelClass: 'snack-error' });
      },
    });
  }

  // Knowledge Base
  loadDocuments() {
    const t = this.tenant();
    if (!t) return;
    this.api.getKnowledgeDocs(t.id).subscribe({
      next: (res) => this.documents.set(res.documents),
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.uploadFile(input.files[0]);
      input.value = '';
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragOver.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.uploadFile(file);
  }

  private uploadFile(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      this.snack.open('El archivo excede el limite de 10 MB', 'OK', { duration: 3000 });
      return;
    }

    const t = this.tenant();
    if (!t) return;
    this.uploading.set(true);
    this.api.uploadKnowledgeDoc(t.id, file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.snack.open('Documento subido — procesando...', 'OK', { duration: 3000 });
        this.loadDocuments();
        setTimeout(() => this.loadDocuments(), 5000);
        setTimeout(() => this.loadDocuments(), 15000);
      },
      error: () => {
        this.uploading.set(false);
        this.snack.open('Error al subir documento', 'OK', { duration: 3000, panelClass: 'snack-error' });
      },
    });
  }

  deleteDoc(docId: string) {
    const t = this.tenant();
    if (!t) return;
    this.api.deleteKnowledgeDoc(t.id, docId).subscribe({
      next: () => {
        this.documents.update((docs) => docs.filter((d) => d.id !== docId));
        this.snack.open('Documento eliminado', 'OK', { duration: 3000 });
      },
      error: () => {
        this.snack.open('Error al eliminar', 'OK', { duration: 3000, panelClass: 'snack-error' });
      },
    });
  }

  // Test Search
  testSearch() {
    const query = this.searchQuery.trim();
    if (!query) return;

    this.searching.set(true);
    this.searchResults.set([]);
    this.searchEmpty.set(false);

    const t = this.tenant();
    if (!t) return;
    this.api.testKnowledgeSearch(t.id, query).subscribe({
      next: (res) => {
        this.searching.set(false);
        if (res.chunks?.length) {
          this.searchResults.set(res.chunks);
        } else {
          this.searchEmpty.set(true);
        }
      },
      error: (err) => {
        this.searching.set(false);
        const errMsg = err.error?.message || '';
        const msg = errMsg.includes('Too many')
          ? 'Demasiadas busquedas. Espera un momento.'
          : 'Error al buscar';
        this.snack.open(msg, 'OK', { duration: 3000, panelClass: 'snack-error' });
      },
    });
  }

  getSimilarityClass(similarity: number): string {
    if (similarity >= 0.5) return 'high';
    if (similarity >= 0.3) return 'medium';
    return 'low';
  }

  truncateContent(content: string): string {
    return content.length > 500 ? content.slice(0, 500) + '...' : content;
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
