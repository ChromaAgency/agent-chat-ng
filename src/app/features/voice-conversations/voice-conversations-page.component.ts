import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../core/services/voice.service';
import { VoiceConversationMessage } from '../../models/voice.types';

@Component({
  selector: 'app-voice-conversations-page',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <p class="qa-eyebrow">Voice Studio</p>
          <h1 class="qa-title">Conversaciones</h1>
          <p class="qa-subtitle">Monitoreá conversaciones de voz y revisá su timeline de mensajes.</p>
        </div>
      </header>

      <nav class="border-border bg-card flex flex-wrap gap-2 rounded-xl border p-2">
        <a
          routerLink="/app/voice/conversations"
          routerLinkActive="bg-primary text-primary-foreground"
          [routerLinkActiveOptions]="{ exact: true }"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          Conversaciones
        </a>
        <a
          routerLink="/app/voice/webhooks"
          routerLinkActive="bg-primary text-primary-foreground"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          Webhooks
        </a>
        <a
          routerLink="/app/voice/api-keys"
          routerLinkActive="bg-primary text-primary-foreground"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          API keys
        </a>
      </nav>

      @if (isLoading()) {
        <div class="qa-empty">
          <p class="text-muted-foreground text-sm">Cargando conversaciones de voz...</p>
        </div>
      } @else if (listErrorMessage()) {
        <div class="qa-error">
          <p class="font-heading font-semibold">No pudimos cargar las conversaciones</p>
          <p class="mt-1 text-sm">{{ listErrorMessage() }}</p>
          <button class="qa-btn-primary mt-3" (click)="conversationsQuery.refetch()">Reintentar</button>
        </div>
      } @else if (!conversations().length) {
        <div class="qa-empty">
          <p class="font-heading text-lg font-semibold">Todavía no hay conversaciones de voz</p>
          <p class="text-muted-foreground mt-2 text-sm">
            Cuando ingresen llamadas o pruebas web, las vas a ver listadas acá.
          </p>
        </div>
      } @else {
        <div class="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <section class="qa-card p-0">
            <header class="border-border border-b px-4 py-3">
              <p class="font-heading font-semibold">Listado</p>
            </header>
            <div class="max-h-[65vh] overflow-y-auto p-2">
              @for (conversation of conversations(); track conversation.id) {
                <button
                  class="hover:bg-muted w-full rounded-xl border border-transparent p-3 text-left transition-colors"
                  [class.bg-muted]="selectedConversationId() === conversation.id"
                  [class.border-border]="selectedConversationId() === conversation.id"
                  (click)="selectConversation(conversation.id)"
                >
                  <div class="flex items-start justify-between gap-2">
                    <p class="font-semibold">#{{ conversation.id }}</p>
                    <span class="text-muted-foreground text-xs">{{ formatDate(conversation.updatedAt) }}</span>
                  </div>
                  @if (conversation.contact) {
                    <p class="text-muted-foreground mt-1 text-sm">{{ conversation.contact }}</p>
                  }
                  @if (conversation.lastMessage) {
                    <p class="text-muted-foreground mt-1 line-clamp-2 text-xs">{{ conversation.lastMessage }}</p>
                  }
                </button>
              }
            </div>
          </section>

          <aside class="qa-card">
            @if (!selectedConversationId()) {
              <div class="qa-empty py-10">
                <p class="text-muted-foreground text-sm">Seleccioná una conversación para ver el detalle.</p>
              </div>
            } @else if (detailIsLoading()) {
              <p class="text-muted-foreground text-sm">Cargando detalle...</p>
            } @else if (detailErrorMessage()) {
              <div class="bg-destructive/10 border-destructive/30 text-destructive rounded-xl border p-3 text-sm">
                {{ detailErrorMessage() }}
              </div>
            } @else if (!selectedConversation()) {
              <div class="qa-empty py-10">
                <p class="text-muted-foreground text-sm">No hay datos para esta conversación.</p>
              </div>
            } @else {
              <header class="border-border mb-4 border-b pb-3">
                <p class="font-heading text-lg font-semibold">Conversación #{{ selectedConversation()!.id }}</p>
                <p class="text-muted-foreground mt-1 text-sm">
                  Última actualización: {{ formatDate(selectedConversation()!.updatedAt) }}
                </p>
              </header>

              @if (!selectedConversation()!.messages.length) {
                <div class="qa-empty py-10">
                  <p class="text-muted-foreground text-sm">Esta conversación todavía no tiene mensajes.</p>
                </div>
              } @else {
                <div class="max-h-[58vh] space-y-3 overflow-y-auto pr-1">
                  @for (message of selectedConversation()!.messages; track message.id) {
                    <article class="border-border rounded-xl border p-3">
                      <div class="mb-1 flex items-center justify-between gap-3">
                        <span class="qa-chip-muted capitalize">{{ roleLabel(message.role) }}</span>
                        <span class="text-muted-foreground text-xs">{{ formatDate(message.timestamp) }}</span>
                      </div>
                      <p class="text-sm">{{ message.text || 'Sin contenido' }}</p>
                    </article>
                  }
                </div>
              }
            }
          </aside>
        </div>
      }
    </section>
  `,
})
export class VoiceConversationsPageComponent {
  private readonly voiceService = inject(VoiceService);

  readonly selectedConversationId = signal<number | null>(null);

  readonly conversationsQuery = injectQuery(() => ({
    queryKey: ['voice-conversations-list'],
    queryFn: () => lastValueFrom(this.voiceService.listConversations()),
  }));

  readonly conversationDetailQuery = injectQuery(() => ({
    queryKey: ['voice-conversation-detail', this.selectedConversationId()],
    enabled: !!this.selectedConversationId(),
    queryFn: () => lastValueFrom(this.voiceService.getConversation(this.selectedConversationId()!)),
  }));

  readonly conversations = computed(() => this.conversationsQuery.data() ?? []);
  readonly selectedConversation = computed(() => this.conversationDetailQuery.data() ?? null);
  readonly isLoading = computed(() => this.conversationsQuery.isLoading());
  readonly detailIsLoading = computed(() => this.conversationDetailQuery.isLoading());
  readonly listErrorMessage = computed(() => this.readErrorMessage(this.conversationsQuery.error()));
  readonly detailErrorMessage = computed(() =>
    this.readErrorMessage(this.conversationDetailQuery.error())
  );

  constructor() {
    effect(() => {
      const firstConversation = this.conversations()[0];
      if (firstConversation && !this.selectedConversationId()) {
        this.selectedConversationId.set(firstConversation.id);
      }
    });
  }

  selectConversation(id: number): void {
    this.selectedConversationId.set(id);
  }

  roleLabel(role: VoiceConversationMessage['role']): string {
    if (role === 'assistant') return 'Asistente';
    if (role === 'system') return 'Sistema';
    return 'Usuario';
  }

  formatDate(value?: string): string {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleString('es-AR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private readErrorMessage(error: unknown): string | null {
    if (!error) return null;
    if (error instanceof Error) return error.message || 'No se pudo completar la operación.';
    return 'No se pudo completar la operación.';
  }
}
