import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  InjectionToken,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConnectionState, Room, RoomEvent } from 'livekit-client';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../../../core/services/voice.service';
import {
  VoiceConversationDetail,
  VoiceConversationMessage,
  WebTestSession,
} from '../../../../models/voice.types';
import { getAgentIdFromRoute } from '../voice-agent-id.util';

type VoiceRoomFactory = () => Room;

export const VOICE_ROOM_FACTORY = new InjectionToken<VoiceRoomFactory>('VOICE_ROOM_FACTORY', {
  providedIn: 'root',
  factory: () => () => new Room(),
});

type TestConnectionState = 'idle' | 'connecting' | 'connected' | 'disconnected';

@Component({
  selector: 'app-voice-test-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="qa-card">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="font-heading text-xl font-semibold">Probar</h2>
          <p class="text-muted-foreground mt-1 text-sm">
            Iniciá una sesión LiveKit desde el navegador para validar audio y transcripción.
          </p>
        </div>
        <div class="flex items-center gap-2">
          @if (isConnected()) {
            <button class="qa-btn-secondary" (click)="disconnect()">Cortar prueba</button>
          } @else {
            <button class="qa-btn-primary" [disabled]="isConnecting() || !agentId()" (click)="startWebTest()">
              {{ isConnecting() ? 'Conectando...' : 'Iniciar prueba web' }}
            </button>
          }
        </div>
      </div>

      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        <article class="border-border rounded-xl border p-3">
          <p class="text-muted-foreground text-xs font-semibold uppercase">Estado</p>
          <p class="mt-1 font-semibold">{{ stateLabel() }}</p>
        </article>
        <article class="border-border rounded-xl border p-3">
          <p class="text-muted-foreground text-xs font-semibold uppercase">Sala</p>
          <p class="mt-1 text-sm">{{ session()?.roomName || '-' }}</p>
        </article>
        <article class="border-border rounded-xl border p-3">
          <p class="text-muted-foreground text-xs font-semibold uppercase">Conversación</p>
          <p class="mt-1 text-sm">{{ session()?.conversationId ?? '-' }}</p>
        </article>
      </div>

      @if (errorMessage()) {
        <div class="bg-destructive/10 border-destructive/30 text-destructive mt-4 rounded-xl border p-3 text-sm">
          {{ errorMessage() }}
        </div>
      }

      <div class="mt-4 rounded-xl border border-dashed p-4">
        <h3 class="font-heading text-sm font-semibold">Transcripción en vivo</h3>
        @if (isPollingTranscript()) {
          <p class="text-muted-foreground mt-1 text-xs">Actualizando cada 4 segundos mientras la llamada está activa.</p>
        }

        @if (!messages().length) {
          <div class="qa-empty mt-3 px-4 py-10">
            <p class="text-muted-foreground text-sm">
              Todavía no hay mensajes para esta prueba. Cuando hables, aparecerán acá.
            </p>
          </div>
        } @else {
          <div class="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
            @for (message of messages(); track message.id) {
              <article class="border-border rounded-xl border p-3">
                <div class="mb-1 flex items-center justify-between gap-3">
                  <span class="qa-chip-muted capitalize">{{ roleLabel(message.role) }}</span>
                  <span class="text-muted-foreground text-xs">{{ formatMessageTime(message.timestamp) }}</span>
                </div>
                <p class="text-sm">{{ message.text || 'Sin contenido' }}</p>
              </article>
            }
          </div>
        }
      </div>
    </section>
  `,
})
export class VoiceTestTabComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly roomFactory = inject(VOICE_ROOM_FACTORY);

  private readonly currentRoom = signal<Room | null>(null);
  private readonly connectionState = signal<TestConnectionState>('idle');
  private readonly transcriptIntervalMs = 4000;
  private transcriptIntervalId: ReturnType<typeof setInterval> | null = null;

  readonly agentId = computed(() => getAgentIdFromRoute(this.route));
  readonly session = signal<WebTestSession | null>(null);
  readonly conversationDetail = signal<VoiceConversationDetail | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly stateLabel = computed(() => {
    const state = this.connectionState();
    if (state === 'connected') return 'Conectado';
    if (state === 'connecting') return 'Conectando';
    if (state === 'disconnected') return 'Desconectado';
    return 'Sin iniciar';
  });

  readonly isConnecting = computed(() => this.connectionState() === 'connecting');
  readonly isConnected = computed(() => this.connectionState() === 'connected');
  readonly isPollingTranscript = computed(() => this.isConnected() && !!this.transcriptIntervalId);
  readonly messages = computed(() => this.conversationDetail()?.messages ?? []);

  async startWebTest(): Promise<void> {
    if (!this.agentId()) {
      return;
    }

    this.errorMessage.set(null);
    this.connectionState.set('connecting');
    this.stopTranscriptPolling();

    try {
      const session = await lastValueFrom(this.voiceService.startWebTest(this.agentId()!));
      this.validateSession(session);
      this.session.set(session);
      this.conversationDetail.set(null);

      const room = this.roomFactory();
      this.registerRoomListeners(room);
      this.currentRoom.set(room);

      await room.connect(session.serverUrl, session.token);
      await room.localParticipant.setMicrophoneEnabled(true);
      this.connectionState.set('connected');
      await this.fetchTranscript();
      this.startTranscriptPolling();
    } catch (error) {
      this.connectionState.set('idle');
      this.stopTranscriptPolling();
      this.errorMessage.set(this.buildErrorMessage(error));
      this.disconnectRoomSilently();
    }
  }

  disconnect(): void {
    this.stopTranscriptPolling();
    this.disconnectRoomSilently();
    this.connectionState.set('disconnected');
  }

  ngOnDestroy(): void {
    this.stopTranscriptPolling();
    this.disconnectRoomSilently();
  }

  roleLabel(role: VoiceConversationMessage['role']): string {
    if (role === 'assistant') return 'Asistente';
    if (role === 'system') return 'Sistema';
    return 'Usuario';
  }

  formatMessageTime(timestamp?: string): string {
    if (!timestamp) return 'Sin hora';
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return 'Sin hora';
    return date.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private registerRoomListeners(room: Room): void {
    room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
      if (state === ConnectionState.Connected) {
        this.connectionState.set('connected');
      } else if (state === ConnectionState.Disconnected) {
        this.connectionState.set('disconnected');
        this.stopTranscriptPolling();
      }
    });
  }

  private validateSession(session: WebTestSession): void {
    if (!session.token?.trim()) {
      throw new Error('No se recibió token de LiveKit para iniciar la prueba.');
    }
    if (!session.serverUrl?.trim()) {
      throw new Error('No se recibió serverUrl de LiveKit para iniciar la prueba.');
    }
    if (!session.roomName?.trim()) {
      throw new Error('No se recibió roomName para iniciar la prueba.');
    }
  }

  private async fetchTranscript(): Promise<void> {
    const conversationId = this.session()?.conversationId;
    if (!conversationId) {
      return;
    }

    const detail = await lastValueFrom(this.voiceService.getConversation(conversationId));
    this.conversationDetail.set(detail);
  }

  private startTranscriptPolling(): void {
    this.stopTranscriptPolling();
    this.transcriptIntervalId = setInterval(() => {
      this.fetchTranscript().catch(() => {
        // ponytail: silencioso para no ensuciar UI en polling; se mantiene último estado válido.
      });
    }, this.transcriptIntervalMs);
  }

  private stopTranscriptPolling(): void {
    if (this.transcriptIntervalId) {
      clearInterval(this.transcriptIntervalId);
      this.transcriptIntervalId = null;
    }
  }

  private disconnectRoomSilently(): void {
    this.currentRoom()?.disconnect();
    this.currentRoom.set(null);
  }

  private buildErrorMessage(error: unknown): string {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      return 'No hay permiso para usar el micrófono. Habilitalo en el navegador y probá otra vez.';
    }

    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return 'No se pudo conectar con la API para iniciar la prueba de voz.';
      }
      return error.error?.detail || error.message || 'No se pudo iniciar la prueba de voz.';
    }

    if (error instanceof Error) {
      const lowerMessage = error.message.toLowerCase();
      if (lowerMessage.includes('microphone') || lowerMessage.includes('mic')) {
        return 'No se pudo publicar el micrófono. Revisá permisos e intentá de nuevo.';
      }
      if (lowerMessage.includes('token')) {
        return 'El token de LiveKit no es válido o expiró. Iniciá otra sesión.';
      }
      return error.message;
    }

    return 'No se pudo iniciar la prueba de voz.';
  }
}
