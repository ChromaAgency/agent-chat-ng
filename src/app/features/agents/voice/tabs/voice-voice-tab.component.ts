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
  selector: 'app-voice-voice-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="qa-card">
      <h2 class="font-heading text-xl font-semibold">Voz</h2>
      <p class="text-muted-foreground mt-1 text-sm">
        Ajustá nombre de voz, idioma y estilo de lectura.
      </p>

      @if (isLoading()) {
        <p class="text-muted-foreground mt-4 text-sm">Cargando draft...</p>
      } @else {
        <div class="mt-5 grid gap-4 md:grid-cols-2">
          <label class="text-sm">
            <span class="mb-1 block font-semibold">Nombre de voz</span>
            <input
              class="border-border bg-card w-full rounded-xl border px-3 py-2"
              [ngModel]="voiceName()"
              (ngModelChange)="voiceName.set($event)"
              placeholder="Ej: Camila"
            />
          </label>
          <label class="text-sm">
            <span class="mb-1 block font-semibold">Idioma</span>
            <input
              class="border-border bg-card w-full rounded-xl border px-3 py-2"
              [ngModel]="voiceLanguage()"
              (ngModelChange)="voiceLanguage.set($event)"
              placeholder="es-AR"
            />
          </label>
        </div>

        <label class="mt-4 block text-sm">
          <span class="mb-1 block font-semibold">Estilo</span>
          <textarea
            class="border-border bg-card min-h-28 w-full rounded-xl border px-3 py-2"
            [ngModel]="voiceStyle()"
            (ngModelChange)="voiceStyle.set($event)"
            placeholder="Ej: cálido, claro y pausado."
          ></textarea>
        </label>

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
export class VoiceVoiceTabComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly voiceService = inject(VoiceService);
  private readonly agentId = computed(() => getAgentIdFromRoute(this.route));

  readonly voiceName = signal('');
  readonly voiceLanguage = signal('es-AR');
  readonly voiceStyle = signal('');

  readonly configQuery = injectQuery(() => ({
    queryKey: ['voice-tab-voice', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: async () => {
      const config = await lastValueFrom(this.voiceService.getVoiceConfig(this.agentId()!));
      this.voiceName.set(config.draft?.voiceName || '');
      this.voiceLanguage.set(config.draft?.voiceLanguage || 'es-AR');
      this.voiceStyle.set(config.draft?.voiceStyle || '');
      return config;
    },
  }));

  readonly saveMutation = injectMutation(() => ({
    mutationFn: async () =>
      lastValueFrom(
        this.voiceService.patchDraft(this.agentId()!, {
          voiceName: this.voiceName(),
          voiceLanguage: this.voiceLanguage(),
          voiceStyle: this.voiceStyle(),
        })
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
      return error.error?.detail || error.message || 'No se pudo guardar la configuración de voz.';
    }
    return error instanceof Error ? error.message : 'No se pudo guardar la configuración de voz.';
  });

  save(): void {
    if (!this.agentId()) {
      return;
    }
    this.saveMutation.mutate();
  }
}
