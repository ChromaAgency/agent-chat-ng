import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRight,
  lucideBot,
  lucideMessageSquare,
  lucideZap,
  lucideShield,
  lucideGitBranch,
} from '@ng-icons/lucide';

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
      lucideGitBranch,
    }),
  ],
  template: `
    <div class="qa-landing min-h-screen">
      <nav class="border-border/80 bg-card/90 sticky top-0 z-50 border-b backdrop-blur-md">
        <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div class="flex items-center gap-3">
            <div class="bg-sidebar-primary text-sidebar-primary-foreground flex size-9 items-center justify-center rounded-lg">
              <img src="qc-round-black.webp" alt="" class="h-5 w-5 brightness-0 invert" />
            </div>
            <div class="leading-tight">
              <p class="font-heading text-sm font-semibold tracking-tight">Quantum Agents</p>
              <p class="text-muted-foreground text-xs">AI Operations</p>
            </div>
          </div>
          <button hlmBtn (click)="handleLogin()" class="qa-btn-primary border-0">
            Iniciar sesión
            <ng-icon name="lucideArrowRight" class="ml-1" />
          </button>
        </div>
      </nav>

      <main class="mx-auto max-w-6xl px-4 pt-20 pb-20 sm:px-6">
        <section class="mb-20 max-w-3xl">
          <p class="qa-eyebrow mb-4">Enterprise AI Ops</p>
          <h1 class="font-heading text-foreground text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
            Operá agentes de IA con control real
          </h1>
          <p class="text-muted-foreground mt-5 max-w-2xl text-lg leading-relaxed">
            Workspaces, canales, tools y flujos en una consola clara. Menos ruido visual, más
            telemetría accionable para equipos de operaciones.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <button hlmBtn size="lg" (click)="handleLogin()" class="qa-btn-primary h-11 border-0 px-6 text-base">
              Empezar
              <ng-icon name="lucideArrowRight" class="ml-1" />
            </button>
            <a href="#capacidades" class="qa-btn-secondary h-11 px-6 text-base">Ver capacidades</a>
          </div>
        </section>

        <section id="capacidades" class="mb-16 grid gap-4 md:grid-cols-3">
          <article class="qa-card">
            <div class="bg-accent text-accent-foreground mb-4 flex size-11 items-center justify-center rounded-lg">
              <ng-icon name="lucideBot" class="text-xl" />
            </div>
            <h3 class="font-heading text-lg font-semibold">Agentes</h3>
            <p class="text-muted-foreground mt-2 text-sm leading-relaxed">
              Configurá prompts, tools y modelos. Seguimiento de volumen y estado online/idle.
            </p>
          </article>
          <article class="qa-card">
            <div class="bg-accent text-accent-foreground mb-4 flex size-11 items-center justify-center rounded-lg">
              <ng-icon name="lucideMessageSquare" class="text-xl" />
            </div>
            <h3 class="font-heading text-lg font-semibold">Multi-canal</h3>
            <p class="text-muted-foreground mt-2 text-sm leading-relaxed">
              WhatsApp, Web, Email y Slack en el mismo hilo operativo, con contexto de workspace.
            </p>
          </article>
          <article class="qa-card">
            <div class="bg-accent text-accent-foreground mb-4 flex size-11 items-center justify-center rounded-lg">
              <ng-icon name="lucideGitBranch" class="text-xl" />
            </div>
            <h3 class="font-heading text-lg font-semibold">Flujos</h3>
            <p class="text-muted-foreground mt-2 text-sm leading-relaxed">
              Orquestá handoffs, triaje y escalados con visibilidad de última ejecución.
            </p>
          </article>
        </section>

        <section class="grid gap-4 md:grid-cols-2">
          <article class="border-border bg-card rounded-lg border p-8">
            <ng-icon name="lucideShield" class="text-primary mb-3 text-2xl" />
            <h3 class="font-heading text-xl font-semibold">Seguridad enterprise</h3>
            <p class="text-muted-foreground mt-2 text-sm leading-relaxed">
              OAuth, workspaces con roles y aislamiento de contexto por equipo.
            </p>
          </article>
          <article class="bg-sidebar-primary text-sidebar-primary-foreground rounded-lg p-8">
            <ng-icon name="lucideZap" class="mb-3 text-2xl opacity-90" />
            <h3 class="font-heading text-xl font-semibold">Ops en tiempo real</h3>
            <p class="mt-2 text-sm leading-relaxed opacity-80">
              Latencia, conversaciones y actividad de agentes en un dashboard pensado para operar.
            </p>
          </article>
        </section>

        <section class="border-border bg-card mt-16 rounded-lg border p-10 text-center">
          <h2 class="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
            Listo para tu próximo workspace
          </h2>
          <p class="text-muted-foreground mx-auto mt-3 max-w-xl text-sm sm:text-base">
            Entrá con tu cuenta Quantum y empezá a conectar canales y agentes.
          </p>
          <button hlmBtn size="lg" (click)="handleLogin()" class="qa-btn-primary mt-6 h-11 border-0 px-8">
            Ir a la consola
            <ng-icon name="lucideArrowRight" class="ml-1" />
          </button>
        </section>
      </main>

      <footer class="border-border border-t py-8">
        <p class="text-muted-foreground text-center text-sm">
          © {{ currentYear }} Quantum Agents. Quantum Corp.
        </p>
      </footer>
    </div>
  `,
  styles: [
    `
      .qa-landing {
        background:
          radial-gradient(circle at 85% 10%, oklch(0.85 0.06 180 / 0.35), transparent 35%),
          radial-gradient(circle at 8% 5%, oklch(0.82 0.05 250 / 0.28), transparent 30%),
          oklch(0.965 0.005 250);
      }
    `,
  ],
})
export class LandingComponent {
  currentYear = new Date().getFullYear();

  handleLogin(): void {
    const codeChallenge = 'challenge';
    window.location.href = `${environment.apiUrl}/o/authorize?client_id=${environment.clientId}&redirect_uri=${environment.redirectUri}&response_type=code&code_challenge=${codeChallenge}&code_challenge_method=plain`;
  }
}
