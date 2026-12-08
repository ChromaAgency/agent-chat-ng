import { Component, input, computed } from '@angular/core';
import { Router } from '@angular/router';
import { AgentFormComponent } from './agent-form.component';

/**
 * Página contenedora para el formulario de agentes
 * Maneja tanto la creación como la edición
 */
@Component({
  selector: 'app-agent-page',
  standalone: true,
  imports: [AgentFormComponent],
  template: `
    <app-agent-form
      [agentId]="id()"
      (agentSaved)="onAgentSaved()"
      (cancelled)="onCancel()"
    />
  `,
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

  onAgentSaved(): void {
    // Navegar de vuelta a la lista
    this.router.navigate(['/app/agents']);
  }

  onCancel(): void {
    // Navegar de vuelta a la lista
    this.router.navigate(['/app/agents']);
  }
}
