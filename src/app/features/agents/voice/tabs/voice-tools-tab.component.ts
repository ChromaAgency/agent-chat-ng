import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../../../core/services/voice.service';
import { VoiceToolDraft } from '../../../../models/voice.types';
import { getAgentIdFromRoute } from '../voice-agent-id.util';

@Component({
  selector: 'app-voice-tools-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="qa-card">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="font-heading text-xl font-semibold">Herramientas</h2>
          <p class="text-muted-foreground mt-1 text-sm">
            Armá una lista liviana de herramientas para el flujo de voz.
          </p>
        </div>
        <button class="qa-btn-secondary" (click)="openModal()">+ Agregar</button>
      </div>

      @if (isLoading()) {
        <p class="text-muted-foreground mt-4 text-sm">Cargando herramientas...</p>
      } @else if (!tools().length) {
        <div class="qa-empty mt-4">
          <p class="text-muted-foreground text-sm">No hay herramientas en el draft de voz.</p>
        </div>
      } @else {
        <div class="mt-4 space-y-3">
          @for (tool of tools(); track $index) {
            <article class="border-border rounded-xl border p-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="font-semibold">{{ tool.name }}</p>
                  @if (tool.description) {
                    <p class="text-muted-foreground mt-1 text-sm">{{ tool.description }}</p>
                  }
                </div>
                <button class="qa-btn-secondary h-8" (click)="remove($index)">Quitar</button>
              </div>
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

    @if (isModalOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 px-4" (click)="closeModal()">
        <div class="bg-card border-border w-full max-w-lg rounded-xl border p-5" (click)="$event.stopPropagation()">
          <h3 class="font-heading text-lg font-semibold">Agregar herramienta</h3>
          <label class="mt-3 block text-sm">
            <span class="mb-1 block font-semibold">Nombre</span>
            <input class="border-border bg-card w-full rounded-xl border px-3 py-2" [(ngModel)]="draftName" />
          </label>
          <label class="mt-3 block text-sm">
            <span class="mb-1 block font-semibold">Descripción</span>
            <textarea
              class="border-border bg-card min-h-24 w-full rounded-xl border px-3 py-2"
              [(ngModel)]="draftDescription"
            ></textarea>
          </label>
          <div class="mt-4 flex justify-end gap-2">
            <button class="qa-btn-secondary" (click)="closeModal()">Cancelar</button>
            <button class="qa-btn-primary" (click)="append()">Agregar</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class VoiceToolsTabComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly tools = signal<VoiceToolDraft[]>([]);
  readonly isModalOpen = signal(false);
  draftName = '';
  draftDescription = '';

  readonly configQuery = injectQuery(() => ({
    queryKey: ['voice-tab-tools', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: async () => {
      const config = await lastValueFrom(this.voiceService.getVoiceConfig(this.agentId()!));
      this.tools.set(config.draft?.tools || []);
      return config;
    },
  }));

  readonly saveMutation = injectMutation(() => ({
    mutationFn: async () =>
      lastValueFrom(this.voiceService.patchDraft(this.agentId()!, { tools: this.tools() })),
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
      return error.error?.detail || error.message || 'No se pudieron guardar las herramientas.';
    }
    return error instanceof Error ? error.message : 'No se pudieron guardar las herramientas.';
  });

  openModal(): void {
    this.draftName = '';
    this.draftDescription = '';
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
  }

  append(): void {
    const name = this.draftName.trim();
    if (!name) {
      return;
    }
    this.tools.update((current) => [
      ...current,
      { name, description: this.draftDescription.trim() || undefined },
    ]);
    this.closeModal();
  }

  remove(index: number): void {
    this.tools.update((current) => current.filter((_, currentIndex) => currentIndex !== index));
  }

  save(): void {
    if (!this.agentId()) {
      return;
    }
    this.saveMutation.mutate();
  }
}
