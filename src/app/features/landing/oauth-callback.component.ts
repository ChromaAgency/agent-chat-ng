import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-zinc-900 to-slate-900">
      <div class="text-center">
        <div class="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-white border-r-transparent"></div>
        <h2 class="text-2xl font-bold text-white mb-2">Signing you in...</h2>
        <p class="text-zinc-400">Please wait while we complete the authentication process.</p>
        
        @if (error()) {
          <div class="mt-6 p-4 bg-red-950 border border-red-800 rounded-lg">
            <p class="text-red-200 font-medium mb-2">Authentication Error</p>
            <p class="text-red-400 text-sm">{{ error() }}</p>
            <button
              (click)="redirectToHome()"
              class="mt-4 px-4 py-2 bg-white text-black rounded-lg hover:bg-zinc-200 transition-colors"
            >
              Return to Home
            </button>
          </div>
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
    // Process OAuth callback
    this.handleOAuthCallback();
  }

    private handleOAuthCallback(): void {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        
        if (!code) {
            this.error.set('Missing authorization code.');
            return;
        }

        // Exchange code for tokens via backend
        this.authService.exchangeCodeForToken(code).subscribe({
            next: (data) => {
                if (data.access_token) {
                    // Store the token
                    this.authService.setAccessToken(data.access_token, new Date(data.expires_at));
                    
                    // Redirect to dashboard
                    this.router.navigate(['/app/dashboard']);
                } else {
                    this.error.set('Authentication failed. Please try again.');
                }
            },
            error: (err) => {
                console.error('OAuth callback error:', err);
                this.error.set('An unexpected error occurred during authentication.');
            }
        });
    }

  redirectToHome(): void {
    this.router.navigate(['/']);
  }
}
