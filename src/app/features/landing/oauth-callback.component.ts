import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div class="text-center">
        <div class="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
        <h2 class="text-2xl font-bold text-slate-800 mb-2">Signing you in...</h2>
        <p class="text-slate-600">Please wait while we complete the authentication process.</p>
        
        @if (error()) {
          <div class="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p class="text-red-800 font-medium mb-2">Authentication Error</p>
            <p class="text-red-600 text-sm">{{ error() }}</p>
            <button
              (click)="redirectToHome()"
              class="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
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

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    // Process OAuth callback
    this.handleOAuthCallback();
  }

  private async handleOAuthCallback(): Promise<void> {
    try {
      // The OAuth process will set cookies via the backend
      // We just need to verify the token is present
      
      // Give the browser a moment to process cookies
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const token = this.authService.getAccessToken();
      
      if (token) {
        // Redirect to dashboard
        this.router.navigate(['/app/dashboard']);
      } else {
        this.error.set('Authentication failed. Please try again.');
      }
    } catch (err) {
      console.error('OAuth callback error:', err);
      this.error.set('An unexpected error occurred during authentication.');
    }
  }

  redirectToHome(): void {
    this.router.navigate(['/']);
  }
}
