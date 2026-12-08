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
  selector: 'app-voice-analysis-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="qa-card">
      <h2 class="font-heading text-xl font-semibold">Análisis</h2>
      <p class="text-muted-foreground mt-1 text-sm">
        Guardá observaciones sobre calidad de audio, intención y resultados.
      </p>

      @if (isLoading()) {
        <p class="text-muted-foreground mt-4 text-sm">Cargando análisis...</p>
      } @else {
        <label class="mt-5 block text-sm">
          <span class="mb-1 block font-semibold">Notas del análisis</span>
          <textarea
            class="border-border bg-card min-h-56 w-full rounded-xl border px-3 py-2"
            [ngModel]="analysisNotes()"
            (ngModelChange)="analysisNotes.set($event)"
            placeholder="Ej: El agente se apura en saludos largos. Conviene pausar medio segundo antes de la propuesta."
          ></textarea>
        </label>
      }

      @if (errorMessage()) {
        <p class="text-destructive mt-3 text-sm">{{ errorMessage() }}</p>
      }

      <div class="mt-4 flex justify-end">
        <button class="qa-btn-primary" [disabled]="isSaving()" (click)="save()">
          {{ isSaving() ? 'Guardando...' : 'Guardar draft' }}
        </button>
      </div>
    </section>
  `,
})
export class VoiceAnalysisTabComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly analysisNotes = signal('');

  readonly configQuery = injectQuery(() => ({
    queryKey: ['voice-tab-analysis', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: async () => {
      const config = await lastValueFrom(this.voiceService.getVoiceConfig(this.agentId()!));
      this.analysisNotes.set(config.draft?.analysisNotes || '');
      return config;
    },
  }));

  readonly saveMutation = injectMutation(() => ({
    mutationFn: async () =>
      lastValueFrom(
        this.voiceService.patchDraft(this.agentId()!, {
          analysisNotes: this.analysisNotes(),
        })
      ),
    onSuccess: () => this.configQuery.refetch(),
  }));

  readonly isLoading = computed(() => this.configQuery.isLoading());
  readonly isSaving = computed(() => this.saveMutation.isPending());
  readonly errorMessage = computed(() => {
    const error = this.saveMutation.error() || this.configQuery.error();
    if (!error) return null;
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo guardar el análisis.';
    }
    return error instanceof Error ? error.message : 'No se pudo guardar el análisis.';
  });

  save(): void {
    if (!this.agentId()) return;
    this.saveMutation.mutate();
  }
}
