import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { VoiceService } from '../../core/services/voice.service';

@Component({
  selector: 'app-voice-api-keys-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive],
  template: `
    <section class="qa-page">
      <header class="qa-page-header">
        <div>
          <p class="qa-eyebrow">Voice Studio</p>
          <h1 class="qa-title">API keys</h1>
          <p class="qa-subtitle">
            Generá llaves para integraciones externas. El secreto se muestra una sola vez.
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
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          Webhooks
        </a>
        <a
          routerLink="/app/voice/api-keys"
          routerLinkActive="bg-primary text-primary-foreground"
          [routerLinkActiveOptions]="{ exact: true }"
          class="text-muted-foreground hover:bg-muted rounded-lg px-3 py-2 text-xs font-semibold transition-colors"
        >
          API keys
        </a>
      </nav>

      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section class="qa-card">
          <h2 class="font-heading text-lg font-semibold">Llaves existentes</h2>
          @if (isLoading()) {
            <p class="text-muted-foreground mt-3 text-sm">Cargando API keys...</p>
          } @else if (!apiKeys().length) {
            <div class="qa-empty mt-4 py-10">
              <p class="text-muted-foreground text-sm">No hay llaves creadas.</p>
            </div>
          } @else {
            <div class="mt-4 space-y-3">
              @for (apiKey of apiKeys(); track apiKey.id) {
                <article class="border-border rounded-xl border p-3">
                  <p class="font-semibold">{{ apiKey.name }}</p>
                  <div class="text-muted-foreground mt-1 text-xs">
                    <p>ID: {{ apiKey.id }}</p>
                    <p>Creada: {{ formatDate(apiKey.createdAt) }}</p>
                    <p>Último uso: {{ formatDate(apiKey.lastUsedAt || undefined) }}</p>
                  </div>
                </article>
              }
            </div>
          }
        </section>

        <aside class="qa-card">
          <h2 class="font-heading text-lg font-semibold">Nueva API key</h2>
          <label class="mt-3 block text-sm">
            <span class="mb-1 block font-semibold">Nombre</span>
            <input
              class="border-border bg-card w-full rounded-xl border px-3 py-2"
              [ngModel]="newKeyName()"
              (ngModelChange)="newKeyName.set($event)"
            />
          </label>

          @if (errorMessage()) {
            <div class="bg-destructive/10 border-destructive/30 text-destructive mt-4 rounded-xl border p-3 text-sm">
              {{ errorMessage() }}
            </div>
          }

          <div class="mt-4 flex justify-end">
            <button class="qa-btn-primary" [disabled]="isCreating()" (click)="createKey()">
              {{ isCreating() ? 'Creando...' : 'Crear API key' }}
            </button>
          </div>

          @if (createdSecret()) {
            <div class="border-border bg-muted/50 mt-4 rounded-xl border p-3">
              <p class="font-semibold">Guardá este secreto ahora</p>
              <p class="text-muted-foreground mt-1 text-xs">No lo vas a poder volver a ver después de cerrar esta pantalla.</p>
              <code class="mt-2 block break-all rounded-lg bg-black px-2 py-1 text-xs text-white">
                {{ createdSecret() }}
              </code>
            </div>
          }
        </aside>
      </div>
    </section>
  `,
})
export class VoiceApiKeysPageComponent {
  private readonly voiceService = inject(VoiceService);

  readonly newKeyName = signal('');
  readonly createdSecret = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly apiKeysQuery = injectQuery(() => ({
    queryKey: ['voice-api-keys'],
    queryFn: () => lastValueFrom(this.voiceService.listApiKeys()),
  }));

  readonly createMutation = injectMutation(() => ({
    mutationFn: (name: string) => lastValueFrom(this.voiceService.createApiKey({ name })),
    onSuccess: (response) => {
      this.createdSecret.set(response.secret || null);
      this.newKeyName.set('');
      this.apiKeysQuery.refetch();
    },
  }));

  readonly apiKeys = computed(() => this.apiKeysQuery.data() ?? []);
  readonly isLoading = computed(() => this.apiKeysQuery.isLoading());
  readonly isCreating = computed(() => this.createMutation.isPending());

  constructor() {
    effect(() => {
      const error = this.createMutation.error();
      if (!error) {
        return;
      }
      this.errorMessage.set(this.readErrorMessage(error));
    });
  }

  createKey(): void {
    const name = this.newKeyName().trim();
    this.errorMessage.set(null);
    this.createdSecret.set(null);

    if (!name) {
      this.errorMessage.set('Ingresá un nombre para la API key.');
      return;
    }

    this.createMutation.mutate(name);
  }

  formatDate(value?: string): string {
    if (!value) {
      return '-';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return '-';
    }
    return date.toLocaleString('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  private readErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.detail || error.message || 'No se pudo crear la API key.';
    }
    if (error instanceof Error && error.message) {
      return error.message;
    }
    return 'No se pudo crear la API key.';
  }
}
