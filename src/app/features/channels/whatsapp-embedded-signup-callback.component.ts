import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  type WhatsAppEmbeddedSignupContext,
  WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY,
} from '../../models/channel.types';
import { ChannelService } from '../../core/services/channel.service';

@Component({
  selector: 'app-whatsapp-embedded-signup-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-background flex min-h-screen items-center justify-center p-4">
      <div class="qa-card w-full max-w-md text-center">
        @if (isLoading()) {
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
          <h1 class="font-heading text-xl font-semibold text-[var(--qa-navy-ink)]">Conectando WhatsApp</h1>
          <p class="qa-subtitle mt-2">
            Estamos completando el registro embebido. Puedes dejar esta ventana abierta.
          </p>
        } @else if (error()) {
          <h1 class="font-heading text-xl font-semibold text-destructive">No se pudo conectar WhatsApp</h1>
          <p class="text-muted-foreground mt-2 text-sm">{{ error() }}</p>
          <button type="button" class="qa-btn-secondary mt-5" (click)="closeWindow()">Cerrar</button>
        } @else {
          <h1 class="font-heading text-xl font-semibold text-[var(--qa-navy-ink)]">WhatsApp conectado</h1>
          <p class="qa-subtitle mt-2">
            El canal quedó vinculado. Esta ventana se cerrará automáticamente.
          </p>
          <button type="button" class="qa-btn-primary mt-5" (click)="closeWindow()">Cerrar ahora</button>
        }
      </div>
    </div>
  `,
})
export class WhatsAppEmbeddedSignupCallbackComponent implements OnInit {
  private readonly channelService = inject(ChannelService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  readonly isLoading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    void this.completeSignup();
  }

  closeWindow(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    window.close();
  }

  private async completeSignup(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) {
      this.error.set('Esta operación solo está disponible en navegador.');
      this.isLoading.set(false);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code') || undefined;
    const state = params.get('state') || undefined;
    const channelIdFromQuery = params.get('channel_id') || undefined;

    const storedContext = this.getStoredContext();
    const channelId = channelIdFromQuery || storedContext?.channelId;

    if (!code) {
      this.error.set('No se recibió el código de autorización de Meta.');
      this.isLoading.set(false);
      this.notifyOpener(false, channelId, 'No se recibió el código de autorización.');
      return;
    }

    try {
      const result = await firstValueFrom(
        this.channelService.completeWhatsAppEmbeddedSignup({
          code,
          state: state ?? storedContext?.state,
          channelId,
        })
      );

      const resolvedChannelId = result.channelId || channelId;
      this.notifyOpener(true, resolvedChannelId, 'WhatsApp conectado correctamente.', result.status);
      sessionStorage.removeItem(WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY);
      this.isLoading.set(false);

      setTimeout(() => {
        if (window.opener) {
          window.close();
          return;
        }

        if (resolvedChannelId) {
          void this.router.navigate(['/app/channels', resolvedChannelId, 'edit']);
          return;
        }

        void this.router.navigate(['/app/channels']);
      }, 900);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo completar la conexión con WhatsApp.';
      this.error.set(message);
      this.notifyOpener(false, channelId, message);
      this.isLoading.set(false);
    }
  }

  private notifyOpener(
    success: boolean,
    channelId?: string,
    message?: string,
    status?: string
  ): void {
    if (!window.opener) {
      return;
    }

    window.opener.postMessage(
      {
        type: 'qc_whatsapp_signup_complete',
        success,
        channelId,
        message,
        status,
      },
      window.location.origin
    );
  }

  private getStoredContext(): WhatsAppEmbeddedSignupContext | null {
    const raw = sessionStorage.getItem(WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw) as WhatsAppEmbeddedSignupContext;
      if (!parsed.channelId) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
