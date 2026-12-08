import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ChannelFormComponent } from './channel-form.component';
import { ChannelService } from '../../core/services/channel.service';
import type { Channel, WebChannelSnippet } from '../../models/channel.types';

@Component({
  selector: 'app-channel-page',
  standalone: true,
  imports: [CommonModule, ChannelFormComponent],
  template: `
    <div class="qa-page max-w-4xl">
      <header class="qa-page-header">
        <div>
          <p class="qa-eyebrow">Canales</p>
          <h1 class="qa-title">{{ pageTitle() }}</h1>
          <p class="qa-subtitle">{{ pageSubtitle() }}</p>
        </div>
      </header>

      <app-channel-form
        [channelId]="id()"
        (channelSaved)="handleChannelSaved($event)"
        (cancelled)="goToList()"
      />

      @if (showWebInstallation()) {
        <section class="qa-form-section">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="qa-form-section-title mb-0 border-0 pb-0">Instalación en sitio web</h2>
              <p class="qa-hint mt-1">Copia y pega este snippet en tu sitio para habilitar el chat.</p>
            </div>
            <button type="button" (click)="regenerateSnippet()" [disabled]="isSnippetLoading()" class="qa-btn-secondary">
              Regenerar
            </button>
          </div>

          @if (snippetError()) {
            <div class="qa-error max-w-none">{{ snippetError() }}</div>
          }

          @if (isSnippetLoading()) {
            <p class="qa-hint">Generando snippet...</p>
          } @else if (webSnippet()) {
            <textarea readonly rows="7" [value]="webSnippet()?.snippet" class="qa-textarea font-mono text-[12px]"></textarea>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" (click)="copySnippet()" class="qa-btn-primary">Copiar snippet</button>
              @if (copied()) {
                <span class="text-primary text-xs font-semibold">Copiado al portapapeles.</span>
              }
            </div>
            @if (webSnippet()?.scriptUrl) {
              <p class="qa-hint">Script URL: {{ webSnippet()?.scriptUrl }}</p>
            }
          }
        </section>
      }
    </div>
  `,
})
export class ChannelPageComponent {
  private readonly router = inject(Router);
  private readonly channelService = inject(ChannelService);

  readonly id = input<string | null>(null);

  readonly currentChannel = signal<Channel | null>(null);
  readonly webSnippet = signal<WebChannelSnippet | null>(null);
  readonly isSnippetLoading = signal(false);
  readonly snippetError = signal<string | null>(null);
  readonly copied = signal(false);

  readonly isEditMode = computed(() => !!this.id());
  readonly showWebInstallation = computed(
    () => this.currentChannel()?.channelIntegration === 'web' && !!this.currentChannel()?.id
  );
  readonly pageTitle = computed(() => (this.isEditMode() ? 'Editar Canal' : 'Crear Canal'));
  readonly pageSubtitle = computed(() =>
    this.isEditMode()
      ? 'Actualiza la configuración e instalación del canal.'
      : 'Configura un nuevo canal y conecta tus conversaciones.'
  );

  constructor() {
    effect(() => {
      const channelId = this.id();
      if (channelId) {
        void this.loadChannelAndSnippet(channelId);
      } else {
        this.currentChannel.set(null);
        this.webSnippet.set(null);
        this.snippetError.set(null);
      }
    });
  }

  async handleChannelSaved(channel: Channel): Promise<void> {
    this.currentChannel.set(channel);

    if (channel.channelIntegration === 'web') {
      if (this.applySnippetFromChannel(channel)) {
        this.snippetError.set(null);
      } else {
        await this.loadWebSnippet(channel.id);
      }
    }

    if (this.id() !== channel.id) {
      await this.router.navigate(['/app/channels', channel.id, 'edit']);
    }
  }

  goToList(): void {
    void this.router.navigate(['/app/channels']);
  }

  async regenerateSnippet(): Promise<void> {
    const channel = this.currentChannel();
    if (!channel) {
      return;
    }

    this.isSnippetLoading.set(true);
    this.snippetError.set(null);

    try {
      const snippet = await firstValueFrom(this.channelService.regenerateWebSnippet(channel.id));
      this.webSnippet.set(snippet);
      this.copied.set(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo regenerar el snippet';
      this.snippetError.set(message);
    } finally {
      this.isSnippetLoading.set(false);
    }
  }

  async copySnippet(): Promise<void> {
    const snippet = this.webSnippet()?.snippet;
    if (!snippet) {
      return;
    }

    try {
      await navigator.clipboard.writeText(snippet);
      this.copied.set(true);
    } catch {
      this.snippetError.set('No se pudo copiar automaticamente. Copia el texto manualmente.');
    }
  }

  private async loadChannelAndSnippet(channelId: string): Promise<void> {
    try {
      const channel = await this.channelService.getById(channelId);
      this.currentChannel.set(channel);

      if (channel.channelIntegration === 'web') {
        if (!this.applySnippetFromChannel(channel)) {
          await this.loadWebSnippet(channelId);
        }
      } else {
        this.webSnippet.set(null);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo cargar el canal';
      this.snippetError.set(message);
    }
  }

  private async loadWebSnippet(channelId: string): Promise<void> {
    this.isSnippetLoading.set(true);
    this.snippetError.set(null);

    try {
      const snippet = await firstValueFrom(this.channelService.getWebSnippet(channelId));
      if (snippet.snippet?.trim()) {
        this.webSnippet.set(snippet);
        return;
      }

      const channel = this.currentChannel();
      if (channel && this.applySnippetFromChannel(channel)) {
        this.snippetError.set(
          'Se está usando web_embed_snippet del backend porque el endpoint de snippet no devolvió contenido.'
        );
        return;
      }

      this.webSnippet.set(
        this.channelService.buildWebEmbedSnippet(channel?.accessToken || 'CHANNEL_EMBED_KEY')
      );
      this.snippetError.set(
        'El backend no devolvió web_embed_snippet ni snippet instalable. Se generó un snippet base compatible con el widget.'
      );
    } catch (error: unknown) {
      const channel = this.currentChannel();
      if (channel && this.applySnippetFromChannel(channel)) {
        const message = error instanceof Error ? error.message : 'Error desconocido';
        this.snippetError.set(
          `No se pudo obtener snippet por endpoint (${message}). Se usa web_embed_snippet del canal.`
        );
        return;
      }

      this.webSnippet.set(
        this.channelService.buildWebEmbedSnippet(channel?.accessToken || 'CHANNEL_EMBED_KEY')
      );

      const message = error instanceof Error ? error.message : 'Error desconocido';
      this.snippetError.set(
        `No se pudo obtener snippet desde backend (${message}). Se generó un snippet base compatible con el widget.`
      );
    } finally {
      this.isSnippetLoading.set(false);
    }
  }

  private applySnippetFromChannel(channel: Channel): boolean {
    const snippet = channel.webEmbedSnippet?.trim();
    if (!snippet) {
      return false;
    }

    this.webSnippet.set({ snippet });
    return true;
  }
}
