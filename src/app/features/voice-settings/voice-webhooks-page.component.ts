import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../core/services/voice.service';
import { VoiceWebhook, VoiceWebhookWritePayload } from '../../models/voice.types';

type WebhookFormModel = {
  name: string;
  url: string;
  eventsText: string;
  enabled: boolean;
};

@Component({
  selector: 'app-voice-webhooks-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <p class="qa-eyebrow">Voice Studio</p>
          <h1 class="qa-title">Webhooks</h1>
          <p class="qa-subtitle">
            Configurá callbacks para eventos de voz. Guardá solamente endpoints reales.
          </p>
        </div>
      </header>

      <nav class="border-border bg-card flex flex-wrap gap-2 rounded-xl border p-2">
        <a
          routerLink="/app/voice/conversations"
          routerLinkActive="bg-primary text-primary-foreground"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          Conversaciones
        </a>
        <a
          routerLink="/app/voice/webhooks"
          routerLinkActive="bg-primary text-primary-foreground"
          [routerLinkActiveOptions]="{ exact: true }"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          Webhooks
        </a>
        <a
          routerLink="/app/voice/api-keys"
          routerLinkActive="bg-primary text-primary-foreground"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          API keys
        </a>
      </nav>

      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section class="qa-card">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-heading text-lg font-semibold">Listado de webhooks</h2>
            <button class="qa-btn-secondary" (click)="beginCreate()">Nuevo</button>
          </div>

          @if (isLoading()) {
            <p class="text-muted-foreground text-sm">Cargando webhooks...</p>
          } @else if (!webhooks().length) {
            <div class="qa-empty py-10">
              <p class="text-muted-foreground text-sm">No hay webhooks configurados todavía.</p>
            </div>
          } @else {
            <div class="space-y-3">
              @for (hook of webhooks(); track hook.id) {
                <article class="border-border rounded-xl border p-3">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <p class="font-semibold">{{ hook.name }}</p>
                      <p class="text-muted-foreground mt-1 text-xs break-all">{{ hook.url }}</p>
                      <div class="mt-2 flex flex-wrap gap-1">
                        @for (eventName of hook.events; track eventName) {
                          <span class="qa-chip-muted">{{ eventName }}</span>
                        }
                      </div>
                    </div>
                    <span [class]="hook.enabled ? 'qa-status-online' : 'qa-status-idle'">
                      {{ hook.enabled ? 'Activo' : 'Pausado' }}
                    </span>
                  </div>
                  <div class="mt-3 flex justify-end gap-2">
                    <button class="qa-btn-secondary h-8" (click)="beginEdit(hook)">Editar</button>
                    <button class="qa-btn-secondary h-8" [disabled]="isDeleting()" (click)="remove(hook.id)">
                      {{ isDeleting() ? 'Eliminando...' : 'Eliminar' }}
                    </button>
                  </div>
                </article>
              }
            </div>
          }
        </section>

        <aside class="qa-card">
          <h2 class="font-heading text-lg font-semibold">
            {{ editingWebhookId() ? 'Editar webhook' : 'Nuevo webhook' }}
          </h2>
          <p class="text-muted-foreground mt-1 text-sm">
            Eventos separados por coma. Ejemplo: <code>call.started, transcript.updated</code>
          </p>

          <label class="mt-4 block text-sm">
            <span class="mb-1 block font-semibold">Nombre</span>
            <input class="border-border bg-card w-full rounded-xl border px-3 py-2" [(ngModel)]="form.name" />
          </label>

          <label class="mt-3 block text-sm">
            <span class="mb-1 block font-semibold">URL</span>
            <input class="border-border bg-card w-full rounded-xl border px-3 py-2" [(ngModel)]="form.url" />
          </label>

          <label class="mt-3 block text-sm">
            <span class="mb-1 block font-semibold">Eventos</span>
            <input
              class="border-border bg-card w-full rounded-xl border px-3 py-2"
              [(ngModel)]="form.eventsText"
              placeholder="call.started, transcript.updated"
            />
          </label>

          <label class="mt-3 inline-flex items-center gap-2 text-sm">
            <input type="checkbox" [(ngModel)]="form.enabled" />
            <span>Activo</span>
          </label>

          @if (errorMessage()) {
            <div class="bg-destructive/10 border-destructive/30 text-destructive mt-4 rounded-xl border p-3 text-sm">
              {{ errorMessage() }}
            </div>
          }

          <div class="mt-4 flex justify-end gap-2">
            <button class="qa-btn-secondary" (click)="resetForm()">Limpiar</button>
            <button class="qa-btn-primary" [disabled]="isSaving()" (click)="save()">
              {{ isSaving() ? 'Guardando...' : editingWebhookId() ? 'Guardar cambios' : 'Crear webhook' }}
            </button>
          </div>
        </aside>
      </div>
    </section>
  `,
})
export class VoiceWebhooksPageComponent {
  private readonly voiceService = inject(VoiceService);

  readonly editingWebhookId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  form: WebhookFormModel = {
    name: '',
    url: '',
    eventsText: '',
    enabled: true,
  };

  readonly webhooksQuery = injectQuery(() => ({
    queryKey: ['voice-webhooks'],
    queryFn: () => lastValueFrom(this.voiceService.listWebhooks()),
  }));

  readonly createMutation = injectMutation(() => ({
    mutationFn: (payload: VoiceWebhookWritePayload) => lastValueFrom(this.voiceService.createWebhook(payload)),
    onSuccess: () => {
      this.webhooksQuery.refetch();
      this.resetForm();
    },
  }));

  readonly updateMutation = injectMutation(() => ({
    mutationFn: ({ id, payload }: { id: number; payload: VoiceWebhookWritePayload }) =>
      lastValueFrom(this.voiceService.updateWebhook(id, payload)),
    onSuccess: () => {
      this.webhooksQuery.refetch();
      this.resetForm();
    },
  }));

  readonly deleteMutation = injectMutation(() => ({
    mutationFn: (id: number) => lastValueFrom(this.voiceService.deleteWebhook(id)),
    onSuccess: () => this.webhooksQuery.refetch(),
  }));

  readonly isLoading = computed(() => this.webhooksQuery.isLoading());
  readonly isSaving = computed(
    () => this.createMutation.isPending() || this.updateMutation.isPending()
  );
  readonly isDeleting = computed(() => this.deleteMutation.isPending());
  readonly webhooks = computed(() => this.webhooksQuery.data() ?? []);

  constructor() {
    effect(() => {
      const mutationError = this.createMutation.error() || this.updateMutation.error() || this.deleteMutation.error();
      if (mutationError) {
        this.errorMessage.set(this.readErrorMessage(mutationError));
      }
    });
  }

  beginCreate(): void {
    this.resetForm();
  }

  beginEdit(hook: VoiceWebhook): void {
    this.editingWebhookId.set(hook.id);
    this.form = {
      name: hook.name || '',
      url: hook.url || '',
      eventsText: (hook.events || []).join(', '),
      enabled: !!hook.enabled,
    };
    this.errorMessage.set(null);
  }

  remove(id: number): void {
    this.errorMessage.set(null);
    this.deleteMutation.mutate(id);
  }

  save(): void {
    this.errorMessage.set(null);
    const payload = this.buildPayload();
    if (!payload) {
      return;
    }

    const webhookId = this.editingWebhookId();
    if (webhookId) {
      this.updateMutation.mutate({ id: webhookId, payload });
      return;
    }

    this.createMutation.mutate(payload);
  }

  resetForm(): void {
    this.editingWebhookId.set(null);
    this.errorMessage.set(null);
    this.form = {
      name: '',
      url: '',
      eventsText: '',
      enabled: true,
    };
  }

  private buildPayload(): VoiceWebhookWritePayload | null {
    const value = this.form;
    const name = value.name.trim();
    const url = value.url.trim();
    const events = value.eventsText
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    if (!name) {
      this.errorMessage.set('Ingresá un nombre para el webhook.');
      return null;
    }
    if (!url) {
      this.errorMessage.set('Ingresá una URL para el webhook.');
      return null;
    }
    if (!events.length) {
      this.errorMessage.set('Definí al menos un evento.');
      return null;
    }

    return {
      name,
      url,
      events,
      enabled: value.enabled,
    };
  }

  private readErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo completar la operación con webhooks.';
    }
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return 'No se pudo completar la operación con webhooks.';
  }
}
