import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-background flex min-h-screen items-center justify-center p-4">
      <div class="qa-card w-full max-w-md text-center">
        @if (!error()) {
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <h1 class="qa-title text-xl">Iniciando sesión</h1>
          <p class="qa-subtitle mt-2">Espera mientras completamos la autenticación.</p>
        } @else {
          <h1 class="qa-title text-xl text-destructive">Error de autenticación</h1>
          <p class="text-muted-foreground mt-2 text-sm">{{ error() }}</p>
          <button type="button" class="qa-btn-primary mt-5" (click)="redirectToHome()">Volver al inicio</button>
        }
      </div>
    </div>
  `,
})
export class OAuthCallbackComponent implements OnInit {
  error = signal<string | null>(null);
  router = inject(Router);
  authService = inject(AuthService);

  ngOnInit(): void {
    this.handleOAuthCallback();
  }

  private handleOAuthCallback(): void {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (!code) {
      this.error.set('Falta el código de autorización.');
      return;
    }

    this.authService.exchangeCodeForToken(code).subscribe({
      next: (data) => {
        if (data.access_token) {
          void this.router.navigate(['/app/dashboard']);
        } else {
          this.error.set('No se pudo autenticar. Intenta de nuevo.');
        }
      },
      error: (err) => {
        console.error('OAuth callback error:', err);
        this.error.set('Ocurrió un error inesperado durante la autenticación.');
      },
    });
  }

  redirectToHome(): void {
    void this.router.navigate(['/']);
  }
}