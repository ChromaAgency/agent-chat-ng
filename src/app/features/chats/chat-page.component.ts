import { Component, input, signal, computed, effect, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { resource } from '@angular/core';
import { MessageService } from '../../core/services/message.service';
import { Message } from '../../models/message.types';

/**
 * ChatPageComponent - Interfaz de chat con mensajes y sidebar
 * 
 * Equivalente a agent-chat/src/app/(protected)/chats/[chatId]/comp.tsx
 * Incluye lista de mensajes, input y sidebar de información
 */
@Component({
  selector: 'app-chat-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex h-full">
      <!-- Panel principal de chat -->
      <div class="flex flex-1 flex-col border-r border-gray-200 bg-white">
        <!-- Header del chat -->
        <div class="flex items-center justify-between border-b border-gray-200 p-4">
          <div>
            <h2 class="text-lg font-semibold">Chat</h2>
            <p class="text-muted-foreground text-sm">Conversación con asistente AI</p>
          </div>
        </div>

        <!-- Área de mensajes -->
        <div #scrollArea class="flex-1 space-y-4 overflow-y-auto p-5">
          @if (isLoading()) {
            <div class="flex h-full items-center justify-center">
              <div class="text-center">
                <div class="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
                <p class="text-muted-foreground">Cargando mensajes...</p>
              </div>
            </div>
          } @else if (error()) {
            <div class="flex h-full items-center justify-center">
              <div class="bg-destructive/10 text-destructive rounded-lg border p-4">
                <p class="text-sm">Error al cargar mensajes</p>
              </div>
            </div>
          } @else {
            @for (message of messages(); track message.id) {
              <!-- Mensaje del usuario -->
              @if (message.userId === currentUserId) {
                <div class="mb-4 flex items-start justify-end">
                  <div class="relative max-w-[70%] rounded-xl rounded-br-none bg-gradient-to-br from-blue-500 to-blue-600 p-3 text-white shadow-sm">
                    <p class="break-words text-sm">{{ message.text }}</p>
                    <span class="mt-1 block text-right text-xs text-blue-100 opacity-75">
                      {{ formatTime(message.time) }}
                    </span>
                  </div>
                  <div class="ml-3 mt-1 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-blue-500 text-white">
                    <span class="text-xs font-semibold">U</span>
                  </div>
                </div>
              }
              <!-- Mensaje del bot -->
              @else {
                <div class="mb-4 flex items-start justify-start">
                  <div class="mr-3 mt-1 flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-gray-300 text-gray-800">
                    <span class="text-xs font-semibold">AI</span>
                  </div>
                  <div class="relative max-w-[70%] rounded-xl rounded-bl-none bg-gradient-to-br from-gray-200 to-gray-300 p-3 text-gray-800 shadow-sm">
                    <p class="break-words text-sm">{{ message.text }}</p>
                    <span class="mt-1 block text-right text-xs text-gray-600 opacity-75">
                      {{ formatTime(message.time) }}
                    </span>
                  </div>
                </div>
              }
            }
            <div #messagesEnd></div>
          }
        </div>

        <!-- Input de mensaje -->
        <div class="flex items-center space-x-2 border-t border-gray-200 p-4">
          <input
            #messageInput
            type="text"
            [(ngModel)]="newMessageText"
            (keydown.enter)="sendMessage()"
            placeholder="Escribe tu mensaje aquí..."
            class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 flex-1 rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          />
          <button
            (click)="sendMessage()"
            [disabled]="!newMessageText().trim() || isSending()"
            class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
          >
            {{ isSending() ? 'Enviando...' : 'Enviar' }}
          </button>
        </div>
      </div>

      <!-- Sidebar de información -->
      <aside class="flex w-80 flex-col border-l border-gray-200 bg-white p-4">
        <h2 class="mb-4 text-lg font-semibold text-gray-800">Información del Contacto</h2>

        <!-- Tarjeta del agente -->
        <div class="bg-card mb-6 rounded-lg border border-gray-100 p-4 text-center shadow-sm">
          <div class="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full border-2 border-blue-400 bg-blue-100 p-0.5">
            <span class="text-3xl font-bold text-blue-600">AI</span>
          </div>
          <h3 class="text-xl font-bold text-gray-900">Asistente AI</h3>
          <p class="mt-1 flex items-center justify-center gap-1 text-sm text-green-500">
            <span class="relative flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-green-500"></span>
            </span>
            Online
          </p>
        </div>

        <!-- Detalles -->
        <div class="space-y-4 text-gray-700">
          <div>
            <p class="text-sm text-gray-500">Función</p>
            <p class="font-medium">Soporte Automatizado</p>
          </div>
          <div>
            <p class="text-sm text-gray-500">Disponibilidad</p>
            <p class="font-medium">24/7</p>
          </div>
          <div class="my-4 border-t border-gray-200"></div>
          <div>
            <p class="mb-2 text-sm text-gray-500">Contactar Agente Humano</p>
            <button class="w-full rounded-md border border-blue-300 px-4 py-2 text-sm text-blue-600 hover:bg-blue-50">
              Solicitar Llamada
            </button>
          </div>
          <div>
            <p class="text-sm text-gray-500">Última Actualización</p>
            <p class="font-medium">{{ currentDate() }}</p>
          </div>
        </div>
      </aside>
    </div>
  `,
})
export class ChatPageComponent {
  private messageService = new MessageService();

  /** ID del chat/thread */
  chatId = input.required<string>();

  /** ID del usuario actual (hardcoded por ahora) */
  currentUserId = 1; // TODO: Obtener del auth store

  /** Texto del nuevo mensaje */
  newMessageText = signal('');

  /** Estado de envío */
  isSending = signal(false);

  /** Referencia al área de scroll */
  @ViewChild('scrollArea') scrollArea!: ElementRef<HTMLDivElement>;
  @ViewChild('messagesEnd') messagesEnd!: ElementRef<HTMLDivElement>;

  /** Resource para cargar mensajes */
  private messagesResource = resource<Message[], Error>({
    loader: async () => {
      const chatId = this.chatId();
      if (!chatId) return [];
      return await this.messageService.getByThreadId(parseInt(chatId)) ;
    },
  });

  /** Estado de carga */
  isLoading = this.messagesResource.isLoading;

  /** Error */
  error = this.messagesResource.error;

  /** Mensajes */
  messages = computed(() => {
    const msgs = this.messagesResource.value() ?? [];
    return msgs.map(msg => ({
      ...msg,
      time: msg.time || new Date().toISOString(),
    }));
  });

  /** Fecha actual formateada */
  currentDate = computed(() => {
    return new Date().toLocaleDateString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  });

  constructor() {
    // Scroll al final cuando cambian los mensajes
    effect(() => {
      this.messages();
      setTimeout(() => this.scrollToBottom(), 100);
    });
  }

  /** Formatea la hora del mensaje */
  formatTime(time: string): string {
    return new Date(time).toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /** Scroll al final de los mensajes */
  private scrollToBottom(): void {
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      console.error('Error scrolling to bottom:', err);
    }
  }

  /** Envía un nuevo mensaje */
  async sendMessage(): Promise<void> {
    const text = this.newMessageText().trim();
    if (!text) return;

    this.isSending.set(true);

    try {
      await this.messageService.create({
        text,
        userId: this.currentUserId,
        threadId: parseInt(this.chatId()),
      });

      // Limpiar input
      this.newMessageText.set('');

      // Recargar mensajes
      this.messagesResource.reload();
    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      // TODO: Mostrar notificación de error
    } finally {
      this.isSending.set(false);
    }
  }
}
