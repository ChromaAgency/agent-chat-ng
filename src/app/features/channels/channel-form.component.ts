import { Component, input, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { resource } from '@angular/core';
import { ChannelService } from '../../core/services/channel.service';
import type { Channel, NewChannel, UpdateChannel } from '../../models/channel.types';

/**
 * ChannelFormComponent - Formulario para crear o editar canales
 * 
 * Equivalente a agent-chat/src/components/channel-form.tsx
 * Usa Signals y httpResource para manejo reactivo
 */
@Component({
  selector: 'app-channel-form',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="bg-card mx-auto w-full max-w-2xl rounded-lg border p-6 shadow-sm">
      <!-- Estado de carga inicial -->
      @if (isLoadingChannel()) {
        <div class="flex items-center justify-center py-12">
          <div class="text-center">
            <div class="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
            <p class="text-muted-foreground">Cargando datos del canal...</p>
          </div>
        </div>
      } @else {
        <form (ngSubmit)="onSubmit()" #channelForm="ngForm">
          <!-- Errores generales -->
          @if (formError()) {
            <div class="bg-destructive/10 text-destructive mb-6 rounded-lg border p-4">
              <p class="text-sm font-medium">{{ formError() }}</p>
            </div>
          }

          <!-- Nombre del canal -->
          <div class="mb-4">
            <label for="name" class="mb-2 block text-sm font-medium">
              Nombre del Canal
            </label>
            <input
              type="text"
              id="name"
              name="name"
              [value]="formData.name()"
              (input)="formData.name.set($any($event.target).value)"
              required
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Ej: WhatsApp Business"
            />
          </div>

          <!-- Tipo de canal -->
          <div class="mb-4">
            <label for="channelType" class="mb-2 block text-sm font-medium">
              Tipo de Canal
            </label>
            <input
              type="text"
              id="channelType"
              name="channelType"
              [value]="formData.channelType()"
              (input)="formData.channelType.set($any($event.target).value)"
              required
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Ej: whatsapp, telegram, slack"
            />
          </div>

          <!-- Integración -->
          <div class="mb-4">
            <label for="channelIntegration" class="mb-2 block text-sm font-medium">
              Integración
            </label>
            <input
              type="text"
              id="channelIntegration"
              name="channelIntegration"
              [value]="formData.channelIntegration()"
              (input)="formData.channelIntegration.set($any($event.target).value)"
              required
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Ej: meta, telegram_bot"
            />
          </div>

          <!-- ID Externo -->
          <div class="mb-4">
            <label for="externalId" class="mb-2 block text-sm font-medium">
              ID Externo
            </label>
            <input
              type="text"
              id="externalId"
              name="externalId"
              [value]="formData.externalId()"
              (input)="formData.externalId.set($any($event.target).value)"
              required
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="ID proporcionado por la plataforma externa"
            />
          </div>

          <!-- Descripción -->
          <div class="mb-4">
            <label for="description" class="mb-2 block text-sm font-medium">
              Descripción
            </label>
            <textarea
              id="description"
              name="description"
              [value]="formData.description()"
              (input)="formData.description.set($any($event.target).value)"
              rows="4"
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-20 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Describe el propósito de este canal..."
            ></textarea>
          </div>

          <!-- ID del Agente -->
          <div class="mb-4">
            <label for="agent" class="mb-2 block text-sm font-medium">
              ID del Agente
            </label>
            <input
              type="number"
              id="agent"
              name="agent"
              [value]="formData.agent()"
              (input)="formData.agent.set(+$any($event.target).value)"
              required
              min="1"
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="ID del agente a usar"
            />
          </div>

          <!-- Token de acceso -->
          <div class="mb-6">
            <label for="accessToken" class="mb-2 block text-sm font-medium">
              Token de Acceso
            </label>
            <input
              type="password"
              id="accessToken"
              name="accessToken"
              [value]="formData.accessToken()"
              (input)="formData.accessToken.set($any($event.target).value)"
              required
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Token de autenticación de la plataforma"
            />
          </div>

          <!-- Botones de acción -->
          <div class="flex justify-end gap-3">
            <a
              routerLink="/channels"
              class="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              Cancelar
            </a>
            <button
              type="submit"
              [disabled]="isSaving() || !channelForm.form.valid"
              class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
            >
              @if (isSaving()) {
                <span class="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-current border-r-transparent"></span>
                Guardando...
              } @else {
                {{ channelId() ? 'Actualizar Canal' : 'Crear Canal' }}
              }
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class ChannelFormComponent {
  private channelService = new ChannelService();
  private router = Router;

  /** ID del canal a editar (opcional) */
  channelId = input<string>();

  /** Datos del formulario */
  formData = {
    name: signal(''),
    channelType: signal(''),
    channelIntegration: signal(''),
    externalId: signal(''),
    description: signal(''),
    agent: signal(0),
    accessToken: signal(''),
  };

  /** Estado de guardado */
  isSaving = signal(false);

  /** Error del formulario */
  formError = signal<string | null>(null);

  /** Resource para cargar canal existente */
  private channelResource = resource({
    loader: async () => {
        const channelId = this.channelId();
      if (!channelId) return null;
      return this.channelService.getById(channelId);
    },
  });

  /** Estado de carga del canal */
  isLoadingChannel = computed(() => this.channelResource.isLoading() && !!this.channelId());

  constructor() {
    // Cargar datos del canal si hay ID
    effect(() => {
      const channel = this.channelResource.value();
      if (channel) {
        this.formData.name.set(channel.name);
        this.formData.channelType.set(channel.channelType);
        this.formData.channelIntegration.set(channel.channelIntegration);
        this.formData.externalId.set(channel.externalId);
        this.formData.description.set(channel.description);
        this.formData.agent.set(channel.agent);
        this.formData.accessToken.set(channel.accessToken || '');
      }
    });
  }

  /** Envía el formulario */
  async onSubmit(): Promise<void> {
    this.isSaving.set(true);
    this.formError.set(null);

    try {
      const data = {
        name: this.formData.name(),
        channelType: this.formData.channelType(),
        channelIntegration: this.formData.channelIntegration(),
        externalId: this.formData.externalId(),
        description: this.formData.description(),
        agent: this.formData.agent(),
        accessToken: this.formData.accessToken(),
      };
      
      if (this.channelId()) {
        // Actualizar canal existente
        const updateData: UpdateChannel = {
          id: this.channelId()!,
          ...data,
        };
        await this.channelService.update(updateData);
      } else {
        // Crear nuevo canal
        const newData: NewChannel = data;
        await this.channelService.create(newData);
      }

      // Navegar de vuelta a la lista
      window.location.href = '/channels';
    } catch (error: any) {
      console.error('Error al guardar canal:', error);
      this.formError.set(error?.message || 'Error al guardar el canal');
    } finally {
      this.isSaving.set(false);
    }
  }
}
