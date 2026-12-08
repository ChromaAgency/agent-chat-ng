import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../../core/services/voice.service';
import { getAgentIdFromRoute } from './voice-agent-id.util';

type VoiceTabLink = {
  label: string;
  path: string;
};

@Component({
  selector: 'app-voice-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <p class="qa-eyebrow">Voz del agente</p>
          <h1 class="qa-title">Studio de voz</h1>
          <p class="qa-subtitle">
            Configurá prompts, TTS/STT, herramientas y pruebas en vivo para este agente.
          </p>
        </div>
        <a [routerLink]="['/app/agents', agentId(), 'edit']" class="qa-btn-secondary">Volver al agente</a>
      </header>

      @if (!agentId()) {
        <div class="qa-empty">
          <p class="text-muted-foreground text-sm">No pudimos detectar el agente seleccionado.</p>
        </div>
      } @else if (isEnabling()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Habilitando canal de voz...</p>
        </div>
      } @else if (needsEnableVoice()) {
        <div class="qa-empty">
          <p class="font-heading text-lg font-semibold">Este agente todavía no tiene voz habilitada</p>
          <p class="text-muted-foreground mt-2 text-sm">
            Activala para editar el draft, publicar versiones y hacer pruebas en navegador.
          </p>
          @if (enableErrorMessage()) {
            <p class="text-destructive mt-3 text-sm">{{ enableErrorMessage() }}</p>
          }
          <button class="qa-btn-primary mt-4" (click)="enableVoice()">Habilitar voz</button>
        </div>
      } @else if (isLoading()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Cargando configuración de voz...</p>
        </div>
      } @else if (queryErrorMessage()) {
        <div class="qa-error">
          <p class="font-heading font-semibold">No pudimos cargar la sección de voz</p>
          <p class="mt-1 text-sm">{{ queryErrorMessage() }}</p>
          <button class="qa-btn-primary mt-3" (click)="voiceConfigQuery.refetch()">Reintentar</button>
        </div>
      } @else {
        <nav class="border-border bg-card flex flex-wrap gap-2 rounded-xl border p-2">
          @for (tab of tabs; track tab.path) {
            <a
              [routerLink]="tab.path"
              routerLinkActive="bg-primary text-primary-foreground"
              [routerLinkActiveOptions]="{ exact: tab.path === 'overlay' }"
              class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
            >
              {{ tab.label }}
            </a>
          }
        </nav>

        <router-outlet />
      }
    </section>
  `,
})
export class VoiceShellComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);

  readonly tabs: VoiceTabLink[] = [
    { label: 'Agente overlay', path: 'overlay' },
    { label: 'Voz', path: 'voz' },
    { label: 'Herramientas', path: 'herramientas' },
    { label: 'Flujo', path: 'flujo' },
    { label: 'Análisis', path: 'analisis' },
    { label: 'Avanzado', path: 'avanzado' },
    { label: 'Versiones', path: 'versiones' },
    { label: 'Probar', path: 'probar' },
  ];

  readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly voiceConfigQuery = injectQuery(() => ({
    queryKey: ['voice-config', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: () => lastValueFrom(this.voiceService.getVoiceConfig(this.agentId()!)),
  }));

  readonly enableMutation = injectMutation(() => ({
    mutationFn: async () => lastValueFrom(this.voiceService.enableVoice(this.agentId()!)),
    onSuccess: () => this.voiceConfigQuery.refetch(),
  }));

  readonly isLoading = computed(() => this.voiceConfigQuery.isLoading());
  readonly isEnabling = computed(() => this.enableMutation.isPending());

  readonly needsEnableVoice = computed(() => {
    const error = this.voiceConfigQuery.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  readonly queryErrorMessage = computed(() => {
    const error = this.voiceConfigQuery.error();
    if (!error || this.needsEnableVoice()) {
      return null;
    }
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'Error al cargar la configuración de voz.';
    }
    return error instanceof Error ? error.message : 'Error al cargar la configuración de voz.';
  });

  readonly enableErrorMessage = computed(() => {
    const error = this.enableMutation.error();
    if (!error) {
      return null;
    }
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo habilitar la voz.';
    }
    return error instanceof Error ? error.message : 'No se pudo habilitar la voz.';
  });

  enableVoice(): void {
    if (!this.agentId()) {
      return;
    }
    this.enableMutation.mutate();
  }
}
