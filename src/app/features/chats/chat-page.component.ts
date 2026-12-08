import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  ViewChild,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Subscription, lastValueFrom } from 'rxjs';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { MessageService } from '../../core/services/message.service';
import { WebSocketService } from '../../core/services/websocket.service';
import { AuthService } from '../../core/services/auth.service';
import type { Message } from '../../models/message.types';
import type { WsEvent } from '../../models/thread.types';

/**
 * ChatPageComponent - Interfaz de chat con mensajes y eventos en tiempo real
 */
@Component({
  selector: 'app-chat-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  host: {
    class: 'flex h-full min-h-0',
  },
  template: `
    <div class="flex h-full min-h-0 w-full">
      <div class="border-border bg-card flex min-h-0 min-w-0 flex-1 flex-col border-r">
        <div class="border-border flex shrink-0 items-center justify-between border-b px-6 py-3">
          <div>
            <h2 class="font-heading text-base font-semibold text-[var(--qa-navy-ink)]">Conversación</h2>
            <p class="text-muted-foreground text-xs">Asistente AI</p>
          </div>
        </div>

        <div #scrollArea class="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          @if (isLoading()) {
            <div class="flex h-full items-center justify-center">
              <div class="text-center">
                <div class="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
                <p class="text-muted-foreground text-sm">Cargando mensajes...</p>
              </div>
            </div>
          } @else if (error()) {
            <div class="flex h-full items-center justify-center p-4">
              <div class="qa-error max-w-sm">
                <p class="font-heading text-sm font-semibold">Error al cargar mensajes</p>
              </div>
            </div>
          } @else {
            @for (message of messages(); track message.id) {
              @if (isCurrentUserMessage(message)) {
                <div class="mb-4 flex items-start justify-end gap-3">
                  <div
                    class="border-primary/20 bg-primary text-primary-foreground relative max-w-[70%] rounded-xl rounded-br-sm border p-3 shadow-sm"
                  >
                    @if (message.messageType !== 'text') {
                      <span class="bg-primary-foreground/15 mb-1 inline-flex rounded-lg px-2 py-0.5 text-[10px] font-semibold uppercase">
                        {{ message.messageType }}
                      </span>
                    }
                    <p class="wrap-break-word text-sm">{{ message.content }}</p>
                    <span class="text-primary-foreground/70 mt-1 block text-right text-xs">
                      {{ formatTime(message.createdAt) }}
                    </span>
                  </div>
                  <div
                    class="bg-primary text-primary-foreground border-border mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                  >
                    <span class="text-xs font-semibold">U</span>
                  </div>
                </div>
              } @else {
                <div class="mb-4 flex items-start justify-start gap-3">
                  <div
                    class="bg-muted text-[var(--qa-navy-ink)] border-border mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                  >
                    <span class="text-xs font-semibold">AI</span>
                  </div>
                  <div
                    class="border-border bg-card text-[var(--qa-navy-ink)] relative max-w-[70%] rounded-xl rounded-bl-sm border p-3 shadow-sm"
                  >
                    @if (message.messageType !== 'text') {
                      <span class="qa-chip-muted mb-1 uppercase">{{ message.messageType }}</span>
                    }
                    <p class="wrap-break-word text-sm">{{ message.content }}</p>
                    <span class="text-muted-foreground mt-1 block text-right text-xs">
                      {{ formatTime(message.createdAt) }}
                    </span>
                  </div>
                </div>
              }
            }

            @if (isOtherUserTyping()) {
              <div class="mb-4 flex items-start justify-start gap-3">
                <div
                  class="bg-muted text-[var(--qa-navy-ink)] border-border mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                >
                  <span class="text-xs font-semibold">AI</span>
                </div>
                <div class="bg-muted text-muted-foreground rounded-xl rounded-bl-sm px-3 py-2 text-xs">
                  Escribiendo...
                </div>
              </div>
            }

            <div #messagesEnd></div>
          }
        </div>

        <div class="border-border flex shrink-0 items-center gap-2 border-t p-4">
          <input
            #messageInput
            type="text"
            [ngModel]="newMessageText()"
            (ngModelChange)="onMessageDraftChange($event)"
            (input)="onTypingInput()"
            (keydown.enter)="sendMessage()"
            (blur)="notifyTyping(false)"
            placeholder="Escribe tu mensaje aquí..."
            class="border-border bg-card focus:border-primary flex h-10 flex-1 rounded-xl border px-3 py-2 text-sm focus:outline-none"
          />
          <button
            (click)="sendMessage()"
            [disabled]="!newMessageText().trim() || isSending()"
            class="qa-btn-primary h-10 px-4 disabled:pointer-events-none disabled:opacity-50"
          >
            {{ isSending() ? 'Enviando...' : 'Enviar' }}
          </button>
        </div>

        @if (sendError()) {
          <div class="px-4 pb-4">
            <p class="border-destructive/30 bg-destructive/10 text-destructive rounded-xl border px-3 py-2 text-sm">
              {{ sendError() }}
            </p>
          </div>
        }
      </div>

      <aside class="border-border bg-card flex w-72 shrink-0 flex-col overflow-y-auto p-4">
        <h2 class="font-heading mb-4 text-base font-semibold text-[var(--qa-navy-ink)]">Contacto</h2>

        <div class="qa-card mb-4 text-center">
          <div class="bg-muted text-primary mx-auto mb-3 flex size-16 items-center justify-center rounded-full text-xl font-bold">
            AI
          </div>
          <h3 class="font-heading text-lg font-semibold text-[var(--qa-navy-ink)]">Asistente AI</h3>
          <p class="qa-status-online mt-2 justify-center">
            <span class="bg-primary size-1.5 rounded-full"></span>
            Online
          </p>
        </div>

        <div class="space-y-3 text-sm">
          <div>
            <p class="text-muted-foreground text-xs font-semibold">Canal</p>
            <p class="font-medium text-[var(--qa-navy-ink)]">#{{ channelId() }}</p>
          </div>
          <div>
            <p class="text-muted-foreground text-xs font-semibold">Thread</p>
            <p class="font-medium text-[var(--qa-navy-ink)]">#{{ threadId() }}</p>
          </div>
          <div class="border-border border-t pt-3">
            <p class="text-muted-foreground mb-2 text-xs font-semibold">Agente humano</p>
            <button type="button" class="qa-btn-secondary w-full">Solicitar llamada</button>
          </div>
          <div>
            <p class="text-muted-foreground text-xs font-semibold">Última actualización</p>
            <p class="font-medium text-[var(--qa-navy-ink)]">{{ currentDate() }}</p>
          </div>
        </div>
      </aside>
    </div>
  `,
})
export class ChatPageComponent implements OnDestroy {
  private readonly messageService = inject(MessageService);
  private readonly wsService = inject(WebSocketService);
  private readonly authService = inject(AuthService);

  channelId = input.required<string>();
  threadId = input.required<string>();

  currentUserIdFromToken = computed(() => this.getCurrentUserIdFromToken());
  currentUserId = signal<number | null>(null);
  newMessageText = signal('');
  isSending = signal(false);
  isOtherUserTyping = signal(false);
  sendError = signal<string | null>(null);

  @ViewChild('scrollArea') scrollArea!: ElementRef<HTMLDivElement>;
  @ViewChild('messagesEnd') messagesEnd!: ElementRef<HTMLDivElement>;

  private wsSubscription: Subscription | null = null;
  private outgoingTypingTimer: ReturnType<typeof setTimeout> | null = null;
  private incomingTypingTimer: ReturnType<typeof setTimeout> | null = null;
  private sentTypingState = false;

  private readonly messageQuery = injectQuery(() => ({
    queryKey: ['messages', this.channelId(), this.threadId()],
    queryFn: async () => {
      return await lastValueFrom(this.messageService.getByThread(this.channelId(), this.threadId()));
    },
  }));

  isLoading = computed(() => this.messageQuery.isLoading());
  error = computed(() => this.messageQuery.error());
  messages = computed(() => this.messageQuery.data() ?? []);

  currentDate = computed(() => {
    return new Date().toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  });

  constructor() {
    effect(() => {
      const tokenUserId = this.currentUserIdFromToken();
      const chatUserId = this.currentUserId();
      const messages = this.messages();

      if (chatUserId !== null || tokenUserId === null || messages.length === 0) {
        return;
      }

      const sameSender = messages.find((message) => message.sender === tokenUserId);
      if (sameSender) {
        this.currentUserId.set(tokenUserId);
        return;
      }

      const sameUser = messages.find((message) => message.user === tokenUserId);
      if (sameUser) {
        this.currentUserId.set(sameUser.sender);
      }
    });

    effect((onCleanup) => {
      const currentThreadId = this.threadId();
      this.channelId();

      this.wsSubscription?.unsubscribe();
      this.wsService.disconnect();

      this.wsSubscription = this.wsService.connect(currentThreadId).subscribe({
        next: (event) => this.handleWsEvent(event),
        error: () => {
          this.isOtherUserTyping.set(false);
        },
      });

      const currentUserId = this.currentUserId() ?? this.currentUserIdFromToken();

      this.wsService.send({
        type: 'join_thread',
        thread_id: Number(currentThreadId),
        ...(currentUserId !== null ? { user_id: currentUserId } : {}),
      });

      onCleanup(() => {
        const cleanupUserId = this.currentUserId() ?? this.currentUserIdFromToken();
        this.wsService.send({
          type: 'leave_thread',
          thread_id: Number(currentThreadId),
          ...(cleanupUserId !== null ? { user_id: cleanupUserId } : {}),
        });
        this.wsSubscription?.unsubscribe();
        this.wsSubscription = null;
        this.wsService.disconnect();
        this.clearTypingState();
      });
    });

    effect(() => {
      this.messages();
      setTimeout(() => this.scrollToBottom(), 100);
    });
  }

  ngOnDestroy(): void {
    this.wsSubscription?.unsubscribe();
    this.wsSubscription = null;
    this.wsService.disconnect();
    this.clearTypingState();
  }

  isCurrentUserMessage(message: Message): boolean {
    const chatUserId = this.currentUserId();
    const tokenUserId = this.currentUserIdFromToken();

    if (chatUserId === null && tokenUserId === null) {
      return false;
    }

    if (chatUserId !== null && message.sender === chatUserId) {
      return true;
    }

    if (tokenUserId !== null && message.user === tokenUserId) {
      return true;
    }

    return false;
  }

  formatTime(time: string): string {
    return new Date(time).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  onTypingInput(): void {
    if (this.sendError()) {
      this.sendError.set(null);
    }

    this.notifyTyping(true);

    if (this.outgoingTypingTimer) {
      clearTimeout(this.outgoingTypingTimer);
    }

    this.outgoingTypingTimer = setTimeout(() => {
      this.notifyTyping(false);
    }, 900);
  }

  notifyTyping(isTyping: boolean): void {
    const threadId = Number(this.threadId());
    const currentUserId = this.currentUserId() ?? this.currentUserIdFromToken();

    if (!Number.isFinite(threadId) || this.sentTypingState === isTyping || currentUserId === null) {
      return;
    }

    this.sentTypingState = isTyping;
    this.wsService.send({
      type: 'typing',
      thread_id: threadId,
      user_id: currentUserId,
      is_typing: isTyping,
    });
  }

  async sendMessage(): Promise<void> {
    const content = this.newMessageText().trim();
    if (!content) return;

    this.sendError.set(null);
    this.isSending.set(true);

    try {
      const currentUserId = this.currentUserId() ?? this.currentUserIdFromToken();
      if (currentUserId === null) {
        this.sendError.set('No se pudo identificar el usuario actual. Recargá la sesión e intentá nuevamente.');
        return;
      }

      const createdMessage = await lastValueFrom(
        this.messageService.create(this.channelId(), this.threadId(), {
          content,
          sender: currentUserId,
        })
      );

      this.currentUserId.set(createdMessage.sender);

      this.newMessageText.set('');
      this.notifyTyping(false);
      await this.messageQuery.refetch();
    } catch (error) {
      this.sendError.set(this.buildSendErrorMessage(error));
      console.error('Error al enviar mensaje:', error);
    } finally {
      this.isSending.set(false);
    }
  }

  onMessageDraftChange(value: string): void {
    this.newMessageText.set(value);
    if (this.sendError()) {
      this.sendError.set(null);
    }
  }

  private handleWsEvent(event: WsEvent): void {
    switch (event.type) {
      case 'new_message':
      case 'message_updated': {
        if (String(event.thread_id) === this.threadId()) {
          this.messageQuery.refetch();
        }
        break;
      }
      case 'typing_indicator': {
        const currentUserId = this.currentUserId() ?? this.currentUserIdFromToken();
        const isOtherUser = currentUserId === null || event.user_id !== currentUserId;
        const sameThread = String(event.thread_id) === this.threadId();
        const shouldShow = isOtherUser && sameThread && event.is_typing;

        this.isOtherUserTyping.set(shouldShow);
        if (this.incomingTypingTimer) {
          clearTimeout(this.incomingTypingTimer);
          this.incomingTypingTimer = null;
        }

        // Evita que el indicador quede prendido si el backend no manda explícitamente is_typing=false.
        if (shouldShow) {
          this.incomingTypingTimer = setTimeout(() => {
            this.isOtherUserTyping.set(false);
            this.incomingTypingTimer = null;
          }, 1500);
        }
        break;
      }
      default:
        break;
    }
  }

  private scrollToBottom(): void {
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error('Error scrolling to bottom:', err);
    }
  }

  private clearTypingState(): void {
    this.sentTypingState = false;
    this.isOtherUserTyping.set(false);
    if (this.outgoingTypingTimer) {
      clearTimeout(this.outgoingTypingTimer);
      this.outgoingTypingTimer = null;
    }
    if (this.incomingTypingTimer) {
      clearTimeout(this.incomingTypingTimer);
      this.incomingTypingTimer = null;
    }
  }

  private buildSendErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.';
      }

      const detail = this.extractApiErrorDetail(error.error);
      if (detail) {
        return detail;
      }

      if (error.status >= 500) {
        return 'El servidor tuvo un problema al enviar el mensaje. Inténtalo nuevamente en unos segundos.';
      }

      return `No se pudo enviar el mensaje (HTTP ${error.status}).`;
    }

    if (error instanceof Error && error.message) {
      return error.message;
    }

    return 'No se pudo enviar el mensaje. Inténtalo nuevamente.';
  }

  private extractApiErrorDetail(payload: unknown): string | null {
    if (typeof payload === 'string' && payload.trim()) {
      return payload.trim();
    }

    if (!payload || typeof payload !== 'object') {
      return null;
    }

    const data = payload as Record<string, unknown>;

    const detail = data['detail'];
    if (typeof detail === 'string' && detail.trim()) {
      return detail.trim();
    }

    const nonFieldErrors = data['non_field_errors'];
    if (Array.isArray(nonFieldErrors)) {
      const firstMessage = nonFieldErrors.find(
        (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
      );
      if (firstMessage) {
        return firstMessage.trim();
      }
    }

    for (const value of Object.values(data)) {
      if (typeof value === 'string' && value.trim()) {
        return value.trim();
      }

      if (Array.isArray(value)) {
        const firstMessage = value.find(
          (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
        );
        if (firstMessage) {
          return firstMessage.trim();
        }
      }
    }

    return null;
  }

  private getCurrentUserIdFromToken(): number | null {
    const token = this.authService.getAccessToken();
    if (!token) {
      return null;
    }

    const parts = token.split('.');
    if (parts.length < 2) {
      return null;
    }

    try {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as Record<string, unknown>;
      const rawUserId = payload['user_id'] ?? payload['id'] ?? payload['sub'];

      if (typeof rawUserId === 'number' && Number.isFinite(rawUserId)) {
        return rawUserId;
      }

      if (typeof rawUserId === 'string') {
        const parsed = Number(rawUserId.trim());
        if (Number.isFinite(parsed)) {
          return parsed;
        }
      }
    } catch {
      return null;
    }

    return null;
  }
}
