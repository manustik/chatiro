import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { LucideAngularModule, Save, Loader2, Upload, Trash2, FileText } from 'lucide-angular';
import { ApiService } from '../core/services/api.service';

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

@Component({
  selector: 'app-bot-config',
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatSnackBarModule, LucideAngularModule],
  template: `
    <div class="page">
      <h1>Configurar Bot</h1>
      <p class="subtitle">Personaliza como se comporta tu asistente virtual</p>

      @if (tenant()) {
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
            <div class="form-group">
              <label>Informacion rapida (FAQ)</label>
              <textarea [(ngModel)]="config.faqContent" name="faqContent" class="input textarea" rows="6"
                placeholder="Escribe aqui informacion basica que el bot usara para responder preguntas..."></textarea>
              <span class="hint">Texto libre que se inyecta directamente al bot. Para documentos extensos, usa la seccion de abajo.</span>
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

        <!-- Knowledge Base -->
        <h2 class="section-title">Base de conocimiento</h2>
        <p class="subtitle">Sube documentos para que el bot los use como referencia al responder</p>

        <div class="glass-card config-card">
          <!-- Upload zone -->
          <div
            class="upload-zone"
            [class.drag-over]="isDragOver()"
            (dragover)="onDragOver($event)"
            (dragleave)="isDragOver.set(false)"
            (drop)="onDrop($event)"
            (click)="fileInput.click()"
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
                        · {{ doc.chunksCount }} fragmentos
                      }
                    </span>
                  </div>
                  <div class="doc-status">
                    @if (doc.status === 'processing') {
                      <span class="status-badge processing">Procesando...</span>
                    } @else if (doc.status === 'ready') {
                      <span class="status-badge ready">Listo</span>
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
      } @else {
        <div class="loading-state">
          <div class="loading-spinner"></div>
          <p>Cargando...</p>
        </div>
      }
    </div>
  `,
  styles: `
    .page { max-width: 640px; }

    h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }

    h2.section-title {
      margin: 40px 0 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }

    .subtitle {
      margin: 6px 0 24px;
      color: var(--text-secondary);
      font-size: 15px;
    }

    .config-card {
      padding: 32px;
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

    .status-badge {
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 10px;
      text-transform: uppercase;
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

  SaveIcon = Save;
  UploadIcon = Upload;
  TrashIcon = Trash2;
  FileIcon = FileText;

  config = {
    botName: '',
    welcomeMessage: '',
    businessDescription: '',
    sector: '',
    faqContent: '',
  };

  ngOnInit() {
    this.api.getMyTenant().subscribe({
      next: (res) => {
        this.tenant.set(res.tenant);
        if (res.tenant) {
          this.config.botName = res.tenant.botName || '';
          this.config.welcomeMessage = res.tenant.welcomeMessage || '';
          this.config.businessDescription = res.tenant.businessDescription || '';
          this.config.sector = res.tenant.sector || '';
          this.config.faqContent = res.tenant.faqContent || '';
          this.loadDocuments();
        }
      },
    });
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
        this.snack.open('Error al guardar', 'OK', { duration: 3000 });
      },
    });
  }

  // Knowledge Base
  loadDocuments() {
    this.api.getKnowledgeDocs().subscribe({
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

    this.uploading.set(true);
    this.api.uploadKnowledgeDoc(file).subscribe({
      next: () => {
        this.uploading.set(false);
        this.snack.open('Documento subido — procesando...', 'OK', { duration: 3000 });
        this.loadDocuments();
        // Poll for status update after a few seconds
        setTimeout(() => this.loadDocuments(), 5000);
        setTimeout(() => this.loadDocuments(), 15000);
      },
      error: () => {
        this.uploading.set(false);
        this.snack.open('Error al subir documento', 'OK', { duration: 3000 });
      },
    });
  }

  deleteDoc(docId: string) {
    this.api.deleteKnowledgeDoc(docId).subscribe({
      next: () => {
        this.documents.update((docs) => docs.filter((d) => d.id !== docId));
        this.snack.open('Documento eliminado', 'OK', { duration: 3000 });
      },
      error: () => {
        this.snack.open('Error al eliminar', 'OK', { duration: 3000 });
      },
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
