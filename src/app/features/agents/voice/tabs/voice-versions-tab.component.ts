import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../../../core/services/voice.service';
import { getAgentIdFromRoute } from '../voice-agent-id.util';

@Component({
  selector: 'app-voice-versions-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="qa-card">
      <h2 class="font-heading text-xl font-semibold">Versiones</h2>
      <p class="text-muted-foreground mt-1 text-sm">
        Publicá el draft actual y restaurá versiones anteriores cuando haga falta.
      </p>

      <div class="border-border bg-muted/40 mt-5 rounded-xl border p-4">
        <label class="text-sm">
          <span class="mb-1 block font-semibold">Resumen de publicación</span>
          <input
            class="border-border bg-card w-full rounded-xl border px-3 py-2"
            [ngModel]="publishSummary()"
            (ngModelChange)="publishSummary.set($event)"
            placeholder="Ej: Ajuste de estilo y tono para soporte postventa."
          />
        </label>
        <div class="mt-3 flex justify-end">
          <button class="qa-btn-primary" [disabled]="isPublishing()" (click)="publish()">
            {{ isPublishing() ? 'Publicando...' : 'Publicar draft' }}
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <p class="text-muted-foreground mt-4 text-sm">Cargando versiones...</p>
      } @else if (!versions().length) {
        <div class="qa-empty mt-4">
          <p class="text-muted-foreground text-sm">Todavía no hay versiones publicadas.</p>
        </div>
      } @else {
        <div class="mt-4 space-y-3">
          @for (version of versions(); track version.id) {
            <article class="border-border flex items-center justify-between gap-3 rounded-xl border p-3">
              <div>
                <p class="font-semibold">Versión #{{ version.id }}</p>
                @if (version.summary) {
                  <p class="text-muted-foreground text-sm">{{ version.summary }}</p>
                }
                <p class="text-muted-foreground text-xs">Creada: {{ version.createdAt }}</p>
              </div>
              <button class="qa-btn-secondary" [disabled]="isRestoring()" (click)="restore(version.id)">
                {{ isRestoring() ? 'Restaurando...' : 'Restaurar' }}
              </button>
            </article>
          }
        </div>
      }

      @if (errorMessage()) {
        <p class="text-destructive mt-3 text-sm">{{ errorMessage() }}</p>
      }
    </section>
  `,
})
export class VoiceVersionsTabComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly publishSummary = signal('');

  readonly versionsQuery = injectQuery(() => ({
    queryKey: ['voice-tab-versions', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: () => lastValueFrom(this.voiceService.listVersions(this.agentId()!)),
  }));

  readonly publishMutation = injectMutation(() => ({
    mutationFn: async () =>
      lastValueFrom(this.voiceService.publish(this.agentId()!, this.publishSummary())),
    onSuccess: () => {
      this.publishSummary.set('');
      this.versionsQuery.refetch();
    },
  }));

  readonly restoreMutation = injectMutation(() => ({
    mutationFn: async (versionId: number) =>
      lastValueFrom(this.voiceService.restoreVersion(this.agentId()!, versionId)),
    onSuccess: () => this.versionsQuery.refetch(),
  }));

  readonly versions = computed(() => this.versionsQuery.data() || []);
  readonly isLoading = computed(() => this.versionsQuery.isLoading());
  readonly isPublishing = computed(() => this.publishMutation.isPending());
  readonly isRestoring = computed(() => this.restoreMutation.isPending());

  readonly errorMessage = computed(() => {
    const error = this.publishMutation.error() || this.restoreMutation.error() || this.versionsQuery.error();
    if (!error) return null;
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo operar con versiones.';
    }
    return error instanceof Error ? error.message : 'No se pudo operar con versiones.';
  });

  publish(): void {
    if (!this.agentId()) return;
    this.publishMutation.mutate();
  }

  restore(versionId: number): void {
    if (!this.agentId()) return;
    this.restoreMutation.mutate(versionId);
  }
}
