import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../../../core/services/voice.service';
import { getAgentIdFromRoute } from '../voice-agent-id.util';

@Component({
  selector: 'app-voice-overlay-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="qa-card">
      <h2 class="font-heading text-xl font-semibold">Agente overlay</h2>
      <p class="text-muted-foreground mt-1 text-sm">
        Definí el prompt base que acompaña las respuestas de voz.
      </p>

      @if (isLoading()) {
        <p class="text-muted-foreground mt-4 text-sm">Cargando draft...</p>
      } @else {
        <label for="overlay-prompt" class="mt-5 block text-sm font-semibold">Prompt de overlay</label>
        <textarea
          id="overlay-prompt"
          class="border-border bg-card mt-2 min-h-44 w-full rounded-xl border px-3 py-2 text-sm"
          [ngModel]="overlayPrompt()"
          (ngModelChange)="overlayPrompt.set($event)"
          placeholder="Ej: Contestá en español rioplatense, con tono claro y resolutivo."
        ></textarea>

        @if (errorMessage()) {
          <p class="text-destructive mt-3 text-sm">{{ errorMessage() }}</p>
        }

        <div class="mt-4 flex justify-end">
          <button class="qa-btn-primary" [disabled]="isSaving()" (click)="save()">
            {{ isSaving() ? 'Guardando...' : 'Guardar draft' }}
          </button>
        </div>
      }
    </section>
  `,
})
export class VoiceOverlayTabComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly overlayPrompt = signal('');

  readonly configQuery = injectQuery(() => ({
    queryKey: ['voice-tab-overlay', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: async () => {
      const config = await lastValueFrom(this.voiceService.getVoiceConfig(this.agentId()!));
      this.overlayPrompt.set(config.draft?.overlayPrompt || '');
      return config;
    },
  }));

  readonly saveMutation = injectMutation(() => ({
    mutationFn: async () =>
      lastValueFrom(
        this.voiceService.patchDraft(this.agentId()!, { overlayPrompt: this.overlayPrompt() })
      ),
    onSuccess: () => this.configQuery.refetch(),
  }));

  readonly isLoading = computed(() => this.configQuery.isLoading());
  readonly isSaving = computed(() => this.saveMutation.isPending());
  readonly errorMessage = computed(() => {
    const error = this.saveMutation.error() || this.configQuery.error();
    if (!error) {
      return null;
    }
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo guardar el draft.';
    }
    return error instanceof Error ? error.message : 'No se pudo guardar el draft.';
  });

  save(): void {
    if (!this.agentId()) {
      return;
    }
    this.saveMutation.mutate();
  }
}
