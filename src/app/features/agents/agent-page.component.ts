import { Component, input, computed } from '@angular/core';
import { Router } from '@angular/router';
import { AgentFormComponent } from './agent-form.component';
import { Agent } from '../../models/agent.types';

/**
 * Página contenedora para el formulario de agentes
 * Maneja tanto la creación como la edición
 */
@Component({
  selector: 'app-agent-page',
  standalone: true,
  imports: [AgentFormComponent],
  template: `
    <div class="page-container">
      <app-agent-form
        [agentId]="id()"
        [mode]="formMode()"
        (agentSaved)="onAgentSaved($event)"
        (cancelled)="onCancel()"
      />
    </div>
  `,
  styles: [
    `
      .page-container {
        min-height: 100vh;
        background-color: #f9fafb;
      }
    `,
  ],
})
export class AgentPageComponent {
  // Inputs desde el router (withComponentInputBinding)
  readonly id = input<string | null>(null);
  readonly mode = input<string>('create');

  // Modo computado
  readonly formMode = computed(() => {
    return this.mode() === 'edit' ? 'edit' : 'create';
  });

  constructor(private router: Router) {}

  onAgentSaved(agent: Agent): void {
    // Navegar de vuelta a la lista
    this.router.navigate(['/agents']);
  }

  onCancel(): void {
    // Navegar de vuelta a la lista
    this.router.navigate(['/agents']);
  }
}
