import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../../../core/services/voice.service';
import { VoiceFlowStepDraft } from '../../../../models/voice.types';
import { getAgentIdFromRoute } from '../voice-agent-id.util';

@Component({
  selector: 'app-voice-flow-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="qa-card">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="font-heading text-xl font-semibold">Flujo</h2>
          <p class="text-muted-foreground mt-1 text-sm">
            Definí los pasos del flujo para guiar la conversación.
          </p>
        </div>
        <button class="qa-btn-secondary" (click)="addStep()">+ Paso</button>
      </div>

      @if (isLoading()) {
        <p class="text-muted-foreground mt-4 text-sm">Cargando flujo...</p>
      } @else if (!steps().length) {
        <div class="qa-empty mt-4">
          <p class="text-muted-foreground text-sm">Todavía no hay pasos configurados.</p>
        </div>
      } @else {
        <div class="mt-4 space-y-3">
          @for (step of steps(); track $index) {
            <article class="border-border rounded-xl border p-3">
              <div class="mb-2 flex items-center justify-between gap-2">
                <p class="text-xs font-semibold">Paso {{ $index + 1 }}</p>
                <button class="qa-btn-secondary h-8" (click)="removeStep($index)">Quitar</button>
              </div>
              <label class="text-sm">
                <span class="mb-1 block font-semibold">Título</span>
                <input
                  class="border-border bg-card w-full rounded-xl border px-3 py-2"
                  [ngModel]="step.title"
                  (ngModelChange)="updateTitle($index, $event)"
                />
              </label>
              <label class="mt-3 block text-sm">
                <span class="mb-1 block font-semibold">Instrucción</span>
                <textarea
                  class="border-border bg-card min-h-24 w-full rounded-xl border px-3 py-2"
                  [ngModel]="step.instruction || ''"
                  (ngModelChange)="updateInstruction($index, $event)"
                ></textarea>
              </label>
            </article>
          }
        </div>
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
export class VoiceFlowTabComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly steps = signal<VoiceFlowStepDraft[]>([]);

  readonly configQuery = injectQuery(() => ({
    queryKey: ['voice-tab-flow', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: async () => {
      const config = await lastValueFrom(this.voiceService.getVoiceConfig(this.agentId()!));
      this.steps.set(config.draft?.flowSteps || []);
      return config;
    },
  }));

  readonly saveMutation = injectMutation(() => ({
    mutationFn: async () =>
      lastValueFrom(this.voiceService.patchDraft(this.agentId()!, { flowSteps: this.steps() })),
    onSuccess: () => this.configQuery.refetch(),
  }));

  readonly isLoading = computed(() => this.configQuery.isLoading());
  readonly isSaving = computed(() => this.saveMutation.isPending());
  readonly errorMessage = computed(() => {
    const error = this.saveMutation.error() || this.configQuery.error();
    if (!error) return null;
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo guardar el flujo.';
    }
    return error instanceof Error ? error.message : 'No se pudo guardar el flujo.';
  });

  addStep(): void {
    this.steps.update((value) => [...value, { title: '', instruction: '' }]);
  }

  removeStep(index: number): void {
    this.steps.update((value) => value.filter((_, currentIndex) => currentIndex !== index));
  }

  updateTitle(index: number, title: string): void {
    this.steps.update((value) =>
      value.map((step, currentIndex) =>
        currentIndex === index ? { ...step, title: title || '' } : step
      )
    );
  }

  updateInstruction(index: number, instruction: string): void {
    this.steps.update((value) =>
      value.map((step, currentIndex) =>
        currentIndex === index ? { ...step, instruction: instruction || '' } : step
      )
    );
  }

  save(): void {
    if (!this.agentId()) return;
    this.saveMutation.mutate();
  }
}
