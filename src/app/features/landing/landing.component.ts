import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowRight, lucideBot, lucideMessageSquare, lucideZap, lucideShield, lucideUsers } from '@ng-icons/lucide';

@Component({
  selector: 'app-landing',
  standalone: true,         
  imports: [CommonModule, HlmButton, NgIcon],
  providers: [
    provideIcons({
      lucideArrowRight,
      lucideBot,
      lucideMessageSquare,
      lucideZap,
      lucideShield,
      lucideUsers
    })
  ],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-black via-zinc-900 to-slate-900">
      <!-- Navigation -->
      <nav class="fixed w-full bg-black/80 backdrop-blur-md shadow-sm border-b border-zinc-800 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between items-center h-16">
            <div class="flex items-center space-x-2">
              <ng-icon name="lucideBot" class="text-white text-2xl" />
              <span class="text-2xl font-bold bg-gradient-to-r from-white to-zinc-300 bg-clip-text text-transparent">
                AgentChat
              </span>
            </div>
            <button
              hlmBtn
              variant="default"
              size="lg"
              (click)="handleLogin()"
              class="bg-white text-black hover:bg-zinc-200 transition-colors"
            >
              Sign In
              <ng-icon name="lucideArrowRight" class="ml-2" />
            </button>
          </div>
        </div>
      </nav>

      <!-- Hero Section -->
      <main class="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div class="max-w-7xl mx-auto">
          <!-- Hero Content -->
          <div class="text-center mb-16 mt-12">
            <h1 class="text-5xl md:text-7xl font-extrabold mb-6">
              <span class="bg-gradient-to-r from-white via-zinc-200 to-zinc-300 bg-clip-text text-transparent">
                Intelligent Agents
              </span>
              <br />
              <span class="text-white">for Modern Teams</span>
            </h1>
            <p class="text-xl md:text-2xl text-zinc-400 mb-8 max-w-3xl mx-auto">
              Build, deploy, and manage AI-powered conversational agents that transform how your team communicates and collaborates.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                hlmBtn
                variant="default"
                size="lg"
                (click)="handleLogin()"
                class="bg-white text-black hover:bg-zinc-200 shadow-lg hover:shadow-2xl transition-all duration-300 text-lg px-8 py-6"
              >
                Get Started Free
                <ng-icon name="lucideArrowRight" class="ml-2" />
              </button>
              <button
                hlmBtn
                variant="outline"
                size="lg"
                class="text-lg px-8 py-6 border-zinc-600  hover:bg-zinc-800 hover:text-white transition-all duration-300"
              >
                Watch Demo
              </button>
            </div>
          </div>

          <!-- Features Grid -->
          <div class="grid md:grid-cols-3 gap-8 mb-16">
            <div class="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <div class="bg-white rounded-full w-16 h-16 flex items-center justify-center mb-6">
                <ng-icon name="lucideBot" class="text-black text-3xl" />
              </div>
              <h3 class="text-2xl font-bold text-white mb-3">Smart Agents</h3>
              <p class="text-zinc-400 leading-relaxed">
                Create intelligent agents that understand context, learn from interactions, and provide personalized responses.
              </p>
            </div>

            <div class="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <div class="bg-white rounded-full w-16 h-16 flex items-center justify-center mb-6">
                <ng-icon name="lucideMessageSquare" class="text-black text-3xl" />
              </div>
              <h3 class="text-2xl font-bold text-white mb-3">Multi-Channel</h3>
              <p class="text-zinc-400 leading-relaxed">
                Deploy your agents across multiple channels and platforms with a unified management interface.
              </p>
            </div>

            <div class="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
              <div class="bg-white rounded-full w-16 h-16 flex items-center justify-center mb-6">
                <ng-icon name="lucideZap" class="text-black text-3xl" />
              </div>
              <h3 class="text-2xl font-bold text-white mb-3">Lightning Fast</h3>
              <p class="text-zinc-400 leading-relaxed">
                Built with performance in mind. Get instant responses and real-time updates across all your conversations.
              </p>
            </div>
          </div>

          <!-- Additional Features -->
          <div class="grid md:grid-cols-2 gap-8 mb-16">
            <div class="bg-white rounded-2xl p-8 text-black shadow-lg border-2 border-zinc-800">
              <ng-icon name="lucideShield" class="mb-4 text-3xl" />
              <h3 class="text-2xl font-bold mb-3">Enterprise Security</h3>
              <p class="text-zinc-700 leading-relaxed">
                Bank-level encryption, secure OAuth authentication, and compliance with industry standards to keep your data safe.
              </p>
            </div>

            <div class="bg-zinc-900 rounded-2xl p-8 text-white shadow-lg border-2 border-white">
              <ng-icon name="lucideUsers" class="mb-4 text-3xl" />
              <h3 class="text-2xl font-bold mb-3">Team Collaboration</h3>
              <p class="text-zinc-300 leading-relaxed">
                Collaborate seamlessly with your team. Share agents, manage permissions, and track performance together.
              </p>
            </div>
          </div>

          <!-- CTA Section -->
          <div class="text-center bg-zinc-900 border-2 border-white rounded-2xl p-12 shadow-xl">
            <h2 class="text-4xl font-bold text-white mb-4">
              Ready to transform your workflow?
            </h2>
            <p class="text-xl text-zinc-400 mb-8">
              Join thousands of teams already using AgentChat to automate and enhance their communications.
            </p>
            <button
              hlmBtn
              variant="default"
              size="lg"
              (click)="handleLogin()"
              class="bg-white text-black hover:bg-zinc-200 shadow-lg hover:shadow-2xl transition-all duration-300 text-lg px-12 py-6"
            >
              Start Building Now
              <ng-icon name="lucideArrowRight" class="ml-2" />
            </button>
          </div>
        </div>
      </main>

      <!-- Footer -->
      <footer class="bg-black border-t border-zinc-800 text-white py-8 mt-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p class="text-zinc-500">
            © {{ currentYear }} AgentChat. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  currentYear = new Date().getFullYear();

  handleLogin(): void {
    // Redirect to OAuth login
    const codeChallenge = 'challenge'; // Implement PKCE code challenge generation as needed
    window.location.href = `${environment.apiUrl}/o/authorize?client_id=${environment.clientId}&redirect_uri=${environment.redirectUri}&response_type=code&code_challenge=${codeChallenge}&code_challenge_method=plain`;
  }
}
