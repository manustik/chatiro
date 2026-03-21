import { Component, inject, signal, computed, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule, Search, Send, Bot, UserRound, ChevronLeft, ChevronUp, Archive, Inbox, AlertCircle } from 'lucide-angular';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../core/services/api.service';
import { TenantService } from '../core/services/tenant.service';
import { BotSwitcherComponent } from '../core/components/bot-switcher.component';

@Component({
  selector: 'app-conversations',
  imports: [CommonModule, FormsModule, LucideAngularModule, BotSwitcherComponent],
  template: `
    <div class="inbox" [class.chat-open]="selectedId()">
      <!-- Sidebar -->
      <div class="sidebar">
        <div class="sidebar-header">
          <div class="sidebar-title-row">
            <h2>Conversaciones</h2>
            <app-bot-switcher (botChanged)="onBotChanged($event)"></app-bot-switcher>
          </div>
          <div class="status-tabs">
            <button
              class="tab"
              [class.active]="statusFilter() === 'open'"
              (click)="setStatusFilter('open')"
            >
              <lucide-icon [img]="InboxIcon" [size]="14"></lucide-icon>
              Abiertas
            </button>
            <button
              class="tab"
              [class.active]="statusFilter() === 'closed'"
              (click)="setStatusFilter('closed')"
            >
              <lucide-icon [img]="ArchiveIcon" [size]="14"></lucide-icon>
              Cerradas
            </button>
          </div>
        </div>
        <div class="search-bar">
          <lucide-icon [img]="SearchIcon" [size]="16"></lucide-icon>
          <input
            type="text"
            placeholder="Buscar..."
            [(ngModel)]="searchQuery"
            (ngModelChange)="onSearch()"
          />
        </div>
        <div class="conversation-list">
          @for (conv of conversations(); track conv.id) {
            <div
              class="conversation-item"
              [class.active]="selectedId() === conv.id"
              [class.has-new]="newMessageIds().has(conv.id)"
              (click)="selectConversation(conv)"
            >
              <div class="conv-avatar">
                {{ getInitials(conv.contactName || conv.phoneNumber) }}
              </div>
              <div class="conv-info">
                <div class="conv-header-row">
                  <span class="conv-name">{{ conv.contactName || conv.phoneNumber }}</span>
                  <span class="conv-time">{{ formatTime(conv.lastMessageAt || conv.updatedAt) }}</span>
                </div>
                <div class="conv-preview-row">
                  <span class="conv-preview">{{ conv.lastMessage?.content || 'Sin mensajes' }}</span>
                  @if (conv.unreadCount > 0) {
                    <span class="unread-badge">{{ conv.unreadCount }}</span>
                  }
                </div>
              </div>
            </div>
          } @empty {
            <div class="empty-state">
              <p>{{ statusFilter() === 'closed' ? 'No hay conversaciones cerradas' : 'No hay conversaciones' }}</p>
            </div>
          }
        </div>
      </div>

      <!-- Chat area -->
      <div class="chat-area">
        @if (selectedConversation()) {
          <!-- Chat header -->
          <div class="chat-header">
            <button class="back-btn" (click)="selectedId.set(null)">
              <lucide-icon [img]="BackIcon" [size]="20"></lucide-icon>
            </button>
            <div class="chat-contact">
              <div class="chat-avatar">
                {{ getInitials(selectedConversation()!.contactName || selectedConversation()!.phoneNumber) }}
              </div>
              <div>
                <div class="chat-name">{{ selectedConversation()!.contactName || selectedConversation()!.phoneNumber }}</div>
                <div class="chat-phone">{{ selectedConversation()!.phoneNumber }}</div>
              </div>
            </div>
            <div class="chat-actions">
              <button
                class="bot-toggle"
                [class.active]="!selectedConversation()!.handedOffToAgent"
                (click)="onToggleBot()"
              >
                <lucide-icon [img]="BotIcon" [size]="16"></lucide-icon>
                {{ selectedConversation()!.handedOffToAgent ? 'Bot pausado' : 'Bot activo' }}
              </button>
              <button
                class="close-toggle"
                (click)="onToggleStatus()"
              >
                <lucide-icon [img]="selectedConversation()!.status === 'open' ? ArchiveIcon : InboxIcon" [size]="16"></lucide-icon>
                {{ selectedConversation()!.status === 'open' ? 'Cerrar' : 'Reabrir' }}
              </button>
            </div>
          </div>

          <!-- Messages -->
          <div class="messages-area" #messagesContainer (scroll)="onMessagesScroll()">
            @if (loadingOlder()) {
              <div class="loading-older">Cargando anteriores...</div>
            }
            @if (nextCursor() && !loadingOlder()) {
              <button class="load-more-btn" (click)="loadOlderMessages()">
                <lucide-icon [img]="ChevronUpIcon" [size]="16"></lucide-icon>
                Cargar mensajes anteriores
              </button>
            }
            @if (loadingMessages()) {
              <div class="loading">Cargando mensajes...</div>
            }
            @for (msg of sortedMessages(); track msg.id) {
              <div class="message" [class.outgoing]="msg.direction === 'outgoing'" [class.incoming]="msg.direction === 'incoming'">
                <div class="bubble">
                  <p>{{ msg.content }}</p>
                  <div class="msg-meta">
                    @if (msg.aiResponse) {
                      <span class="ai-badge">
                        <lucide-icon [img]="BotIcon" [size]="12"></lucide-icon>
                        AI
                      </span>
                    }
                    <span class="msg-time">{{ formatMessageTime(msg.createdAt) }}</span>
                  </div>
                </div>
              </div>
            }
          </div>

          <!-- Input bar -->
          @if (selectedConversation()!.status === 'open') {
            <div class="input-bar">
              <textarea
                #messageInput
                [(ngModel)]="newMessage"
                placeholder="Escribe un mensaje..."
                (keydown)="onKeydown($event)"
                rows="1"
              ></textarea>
              <button class="send-btn" (click)="onSend()" [disabled]="!newMessage.trim() || sending()">
                <lucide-icon [img]="SendIcon" [size]="18"></lucide-icon>
              </button>
            </div>
          } @else {
            <div class="closed-bar">
              Conversacion cerrada
              <button class="reopen-btn" (click)="onToggleStatus()">Reabrir</button>
            </div>
          }
          @if (sendError()) {
            <div class="send-error">
              <lucide-icon [img]="AlertIcon" [size]="16"></lucide-icon>
              {{ sendError() }}
            </div>
          }
        } @else {
          <div class="no-chat">
            <div class="no-chat-icon">
              <lucide-icon [img]="UserIcon" [size]="48"></lucide-icon>
            </div>
            <p>Selecciona una conversacion para empezar</p>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin: -32px -40px;
      height: 100vh;
    }

    .inbox {
      display: flex;
      height: 100%;
    }

    /* Sidebar */
    .sidebar {
      width: 360px;
      min-width: 360px;
      display: flex;
      flex-direction: column;
      background: rgba(255, 255, 255, 0.03);
      border-right: 1px solid var(--border-glass);
    }

    .sidebar-header {
      padding: 20px 20px 12px;
    }

    .sidebar-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }

    .sidebar-header h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
    }

    .status-tabs {
      display: flex;
      gap: 4px;
      background: rgba(255, 255, 255, 0.04);
      border-radius: var(--radius-sm);
      padding: 3px;
    }

    .tab {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 7px 12px;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: var(--text-muted);
      font-family: var(--font);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }

    .tab.active {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-primary);
    }

    .tab:hover:not(.active) {
      color: var(--text-secondary);
    }

    .search-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 12px 8px;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-glass);
      color: var(--text-muted);
    }

    .search-bar input {
      flex: 1;
      background: none;
      border: none;
      outline: none;
      color: var(--text-primary);
      font-size: 14px;
      font-family: var(--font);
    }

    .search-bar input::placeholder {
      color: var(--text-muted);
    }

    .conversation-list {
      flex: 1;
      overflow-y: auto;
    }

    .conversation-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      cursor: pointer;
      transition: background 0.15s;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    }

    .conversation-item:hover {
      background: rgba(255, 255, 255, 0.04);
    }

    .conversation-item.active {
      background: var(--accent-glow);
    }

    .conversation-item.has-new:not(.active) {
      animation: pulse-bg 1s ease;
    }

    @keyframes pulse-bg {
      0%, 100% { background: transparent; }
      50% { background: rgba(108, 92, 231, 0.12); }
    }

    .conv-avatar {
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 600;
      color: var(--text-secondary);
      flex-shrink: 0;
    }

    .conv-info {
      flex: 1;
      min-width: 0;
    }

    .conv-header-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
    }

    .conv-name {
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .conv-time {
      font-size: 11px;
      color: var(--text-muted);
      flex-shrink: 0;
    }

    .conv-preview-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-top: 3px;
    }

    .conv-preview {
      font-size: 13px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .unread-badge {
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 10px;
      background: var(--accent);
      color: white;
      font-size: 11px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .empty-state {
      padding: 40px 20px;
      text-align: center;
      color: var(--text-muted);
      font-size: 14px;
    }

    /* Chat area */
    .chat-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .chat-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 20px;
      border-bottom: 1px solid var(--border-glass);
      background: rgba(255, 255, 255, 0.02);
    }

    .back-btn {
      display: none;
      background: none;
      border: none;
      color: var(--text-secondary);
      cursor: pointer;
      padding: 4px;
    }

    .chat-contact {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
    }

    .chat-avatar {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .chat-name {
      font-size: 15px;
      font-weight: 600;
    }

    .chat-phone {
      font-size: 12px;
      color: var(--text-muted);
    }

    .chat-actions {
      display: flex;
      gap: 8px;
    }

    .bot-toggle, .close-toggle {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 100px;
      font-size: 12px;
      font-weight: 600;
      font-family: var(--font);
      border: 1px solid var(--border-glass);
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 0.2s;
    }

    .bot-toggle.active {
      background: var(--accent-glow);
      border-color: var(--accent);
      color: var(--accent-light);
    }

    .bot-toggle:hover, .close-toggle:hover {
      background: rgba(255, 255, 255, 0.08);
    }

    .bot-toggle.active:hover {
      background: var(--accent-glow);
    }

    /* Messages */
    .messages-area {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .loading, .loading-older {
      text-align: center;
      color: var(--text-muted);
      padding: 12px;
      font-size: 13px;
    }

    .load-more-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      align-self: center;
      padding: 8px 16px;
      border: 1px solid var(--border-glass);
      border-radius: 100px;
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-muted);
      font-size: 12px;
      font-weight: 600;
      font-family: var(--font);
      cursor: pointer;
      transition: all 0.15s;
      margin-bottom: 8px;
    }

    .load-more-btn:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-secondary);
    }

    .message {
      display: flex;
      max-width: 70%;
    }

    .message.incoming {
      align-self: flex-start;
    }

    .message.outgoing {
      align-self: flex-end;
    }

    .bubble {
      padding: 10px 14px;
      font-size: 14px;
      line-height: 1.5;
    }

    .incoming .bubble {
      background: rgba(255, 255, 255, 0.06);
      border-radius: 16px 16px 16px 4px;
      color: var(--text-primary);
    }

    .outgoing .bubble {
      background: var(--accent);
      border-radius: 16px 16px 4px 16px;
      color: white;
    }

    .bubble p {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .msg-meta {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 6px;
      margin-top: 4px;
    }

    .msg-time {
      font-size: 11px;
      opacity: 0.6;
    }

    .ai-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--accent-glow);
      color: var(--accent-light);
    }

    /* Input bar */
    .input-bar {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      padding: 14px 20px;
      border-top: 1px solid var(--border-glass);
      background: rgba(255, 255, 255, 0.02);
    }

    .input-bar textarea {
      flex: 1;
      resize: none;
      border: 1px solid var(--border-glass);
      border-radius: var(--radius-sm);
      background: rgba(255, 255, 255, 0.05);
      color: var(--text-primary);
      font-size: 14px;
      font-family: var(--font);
      padding: 12px 16px;
      max-height: 120px;
      outline: none;
      transition: border-color 0.2s;
    }

    .input-bar textarea:focus {
      border-color: var(--accent);
    }

    .input-bar textarea::placeholder {
      color: var(--text-muted);
    }

    .send-btn {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-sm);
      background: var(--accent);
      color: white;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: opacity 0.2s;
      flex-shrink: 0;
    }

    .send-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .send-btn:not(:disabled):hover {
      opacity: 0.85;
    }

    .closed-bar {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 16px 20px;
      border-top: 1px solid var(--border-glass);
      background: rgba(255, 255, 255, 0.02);
      color: var(--text-muted);
      font-size: 14px;
    }

    .reopen-btn {
      padding: 6px 16px;
      border: 1px solid var(--border-glass);
      border-radius: 100px;
      background: transparent;
      color: var(--accent-light);
      font-family: var(--font);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }

    .reopen-btn:hover {
      background: var(--accent-glow);
      border-color: var(--accent);
    }

    .send-error {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      margin: 0 20px 12px;
      border-radius: var(--radius-sm);
      background: rgba(255, 107, 107, 0.1);
      border: 1px solid rgba(255, 107, 107, 0.2);
      color: var(--danger);
      font-size: 13px;
      font-weight: 500;
      animation: fadeIn 0.2s ease;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* No chat selected */
    .no-chat {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      color: var(--text-muted);
    }

    .no-chat-icon {
      width: 88px;
      height: 88px;
      border-radius: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.05);
    }

    .no-chat p {
      font-size: 15px;
      margin: 0;
    }

    /* Responsive: mobile */
    @media (max-width: 768px) {
      .sidebar {
        width: 100%;
        min-width: 100%;
      }

      .chat-area {
        display: none;
      }

      .inbox.chat-open .sidebar {
        display: none;
      }

      .inbox.chat-open .chat-area {
        display: flex;
      }

      .back-btn {
        display: block;
      }

      .chat-actions {
        flex-wrap: wrap;
      }
    }
  `,
})
export class ConversationsComponent implements OnInit, OnDestroy, AfterViewChecked {
  private api = inject(ApiService);
  private tenantService = inject(TenantService);
  private route = inject(ActivatedRoute);

  SearchIcon = Search;
  SendIcon = Send;
  BotIcon = Bot;
  UserIcon = UserRound;
  BackIcon = ChevronLeft;
  ChevronUpIcon = ChevronUp;
  ArchiveIcon = Archive;
  InboxIcon = Inbox;
  AlertIcon = AlertCircle;

  tenant = signal<any>(null);
  conversations = signal<any[]>([]);
  selectedId = signal<string | null>(null);
  messages = signal<any[]>([]);
  loadingMessages = signal(false);
  loadingOlder = signal(false);
  sending = signal(false);
  sendError = signal('');
  statusFilter = signal<'open' | 'closed'>('open');
  nextCursor = signal<string | null>(null);
  newMessageIds = signal<Set<string>>(new Set());
  searchQuery = '';
  newMessage = '';

  private pollInterval: any;
  private shouldScrollToBottom = false;
  private previousConvIds = new Set<string>();

  @ViewChild('messagesContainer') messagesContainer?: ElementRef<HTMLElement>;

  selectedConversation = computed(() => {
    const id = this.selectedId();
    return this.conversations().find((c) => c.id === id) || null;
  });

  sortedMessages = computed(() => {
    return [...this.messages()].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  });

  private get tenantId(): string | null {
    return this.tenant()?.id || null;
  }

  ngOnInit() {
    this.pollInterval = setInterval(() => this.poll(), 5000);
  }

  onBotChanged(t: any) {
    this.tenant.set(t);
    this.selectedId.set(null);
    this.messages.set([]);
    this.sendError.set('');
    const phoneFilter = this.route.snapshot.queryParamMap.get('phone');
    if (phoneFilter) {
      this.searchQuery = phoneFilter;
    }
    this.loadConversations();
  }

  ngOnDestroy() {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom && this.messagesContainer) {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.shouldScrollToBottom = false;
    }
  }

  setStatusFilter(status: 'open' | 'closed') {
    this.statusFilter.set(status);
    this.loadConversations();
  }

  loadConversations() {
    if (!this.tenantId) return;
    this.api
      .getConversations(this.tenantId, this.statusFilter(), this.searchQuery || undefined)
      .subscribe({
        next: (res) => {
          this.conversations.set(res.conversations);
          // Track which conversations had new activity
          const currentIds = new Set(res.conversations.map((c: any) => c.id));
          this.previousConvIds = currentIds;
        },
        error: (err) => console.error('[Inbox] Error loading conversations:', err),
      });
  }

  onSearch() {
    this.loadConversations();
  }

  selectConversation(conv: any) {
    this.selectedId.set(conv.id);
    this.nextCursor.set(null);
    this.loadMessages(conv.id);
    // Clear new message indicator for this conversation
    this.newMessageIds.update((ids) => {
      const next = new Set(ids);
      next.delete(conv.id);
      return next;
    });
  }

  loadMessages(conversationId: string) {
    if (!this.tenantId) return;
    this.loadingMessages.set(true);
    this.api.getMessages(this.tenantId, conversationId).subscribe({
      next: (res) => {
        this.messages.set(res.messages);
        this.nextCursor.set(res.nextCursor);
        this.loadingMessages.set(false);
        this.shouldScrollToBottom = true;
        // Update conversation data (resets unreadCount)
        const convs = this.conversations();
        this.conversations.set(
          convs.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0 } : c,
          ),
        );
      },
      error: () => this.loadingMessages.set(false),
    });
  }

  loadOlderMessages() {
    const cursor = this.nextCursor();
    if (!cursor || !this.tenantId || !this.selectedId()) return;

    this.loadingOlder.set(true);
    const container = this.messagesContainer?.nativeElement;
    const prevScrollHeight = container?.scrollHeight ?? 0;

    this.api.getMessages(this.tenantId, this.selectedId()!, cursor).subscribe({
      next: (res) => {
        // Prepend older messages
        this.messages.update((msgs) => [...res.messages, ...msgs]);
        this.nextCursor.set(res.nextCursor);
        this.loadingOlder.set(false);
        // Maintain scroll position after prepending
        requestAnimationFrame(() => {
          if (container) {
            container.scrollTop = container.scrollHeight - prevScrollHeight;
          }
        });
      },
      error: () => this.loadingOlder.set(false),
    });
  }

  onMessagesScroll() {
    const el = this.messagesContainer?.nativeElement;
    if (!el || !this.nextCursor() || this.loadingOlder()) return;
    // Auto-load when scrolled near the top
    if (el.scrollTop < 60) {
      this.loadOlderMessages();
    }
  }

  onSend() {
    const msg = this.newMessage.trim();
    if (!msg || !this.tenantId || !this.selectedId()) return;

    this.sending.set(true);
    this.sendError.set('');
    this.api
      .sendInboxMessage(this.tenantId, this.selectedId()!, msg)
      .subscribe({
        next: (res) => {
          this.messages.update((msgs) => [...msgs, res.message]);
          this.newMessage = '';
          this.sending.set(false);
          this.shouldScrollToBottom = true;
          const convs = this.conversations();
          this.conversations.set(
            convs.map((c) =>
              c.id === this.selectedId() ? { ...c, handedOffToAgent: true } : c,
            ),
          );
        },
        error: (err) => {
          this.sending.set(false);
          const msg = err.error?.message || err.message || '';
          if (err.status === 403 && msg.includes('WhatsApp')) {
            this.sendError.set('WhatsApp no esta conectado. Conectalo desde Ajustes > WhatsApp.');
          } else {
            this.sendError.set('Error al enviar el mensaje. Intenta de nuevo.');
          }
          setTimeout(() => this.sendError.set(''), 5000);
        },
      });
  }

  onToggleBot() {
    const conv = this.selectedConversation();
    if (!conv || !this.tenantId) return;

    const botActive = conv.handedOffToAgent;
    this.api.toggleBot(this.tenantId, conv.id, botActive).subscribe({
      next: (res) => {
        const convs = this.conversations();
        this.conversations.set(
          convs.map((c) =>
            c.id === conv.id
              ? { ...c, handedOffToAgent: res.conversation.handedOffToAgent }
              : c,
          ),
        );
      },
    });
  }

  onToggleStatus() {
    const conv = this.selectedConversation();
    if (!conv || !this.tenantId) return;

    const newStatus = conv.status === 'open' ? 'closed' : 'open';
    this.api.updateConversationStatus(this.tenantId, conv.id, newStatus).subscribe({
      next: () => {
        // Remove from current list (it moved to the other tab)
        this.conversations.update((convs) => convs.filter((c) => c.id !== conv.id));
        this.selectedId.set(null);
      },
    });
  }

  onKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSend();
    }
  }

  private poll() {
    if (!this.tenantId) return;

    // Poll conversations
    this.api
      .getConversations(this.tenantId, this.statusFilter(), this.searchQuery || undefined)
      .subscribe({
        next: (res) => {
          const oldConvs = this.conversations();
          const newConvs = res.conversations;

          // Detect conversations with new messages
          const newIds = new Set<string>();
          for (const nc of newConvs) {
            const old = oldConvs.find((o: any) => o.id === nc.id);
            if (old && nc.lastMessage?.id !== old.lastMessage?.id && nc.id !== this.selectedId()) {
              newIds.add(nc.id);
            }
          }
          if (newIds.size > 0) {
            this.newMessageIds.update((ids) => {
              const merged = new Set(ids);
              newIds.forEach((id) => merged.add(id));
              return merged;
            });
            // Clear animation after 2s
            setTimeout(() => {
              this.newMessageIds.update((ids) => {
                const next = new Set(ids);
                newIds.forEach((id) => next.delete(id));
                return next;
              });
            }, 2000);
          }

          this.conversations.set(newConvs);
        },
      });

    // Poll messages for active chat
    if (this.selectedId()) {
      this.api.getMessages(this.tenantId, this.selectedId()!).subscribe({
        next: (res) => {
          const current = this.messages();
          if (res.messages.length !== current.length) {
            this.messages.set(res.messages);
            this.shouldScrollToBottom = true;
          }
        },
      });
    }
  }

  getInitials(name: string): string {
    if (!name) return '?';
    if (/^\+?\d+$/.test(name)) return name.slice(-2);
    return name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  formatTime(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'ahora';
    if (mins < 60) return `hace ${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `hace ${hours}h`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `hace ${days}d`;
    return date.toLocaleDateString('es', { day: 'numeric', month: 'short' });
  }

  formatMessageTime(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('es', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
