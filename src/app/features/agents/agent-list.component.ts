import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AgentService } from '../../core/services/agent.service';
import { Agent } from '../../models/agent.types';
import { injectMutation, injectQuery } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';

/**
 * Componente para listar todos los agentes
 * Utiliza httpResource y Signals para gestión de estado reactiva
 */
@Component({
  selector: 'app-agent-list',
  imports: [CommonModule, FormsModule, RouterLink, HlmButton, NgIcon],
  providers: [provideIcons({ lucideSearch })],
  templateUrl: './agent-list.component.html',
  styleUrls: ['./agent-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgentListComponent {
  private readonly agentService = inject(AgentService);
  agentQuery = injectQuery(() => ({
    queryKey: ['agents'],
    queryFn: () => {
      const agents = lastValueFrom(this.agentService.getAgents());
      this.isFetchingAfterDelete.set(false);
      return agents;
    },
    
    
  }));

  agentDelete = injectMutation(() => ({
    mutationFn: async (agentId: string) => {
      this.isFetchingAfterDelete.set(true);
      return lastValueFrom(this.agentService.deleteAgent(agentId));
    },
    onSuccess: () => {
      this.agentToDelete.set(null);
      this.agentQuery.refetch();

    },
  }))

  isFetchingAfterDelete = signal(false);
  readonly searchQuery = signal('');
  // Acceso directo al resource
  readonly agents = computed<Agent[]>(() => this.agentQuery.data() || []);

  readonly filteredAgents = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const list = this.agents();
    if (!query) return list;
    return list.filter(
      (agent) =>
        agent.name.toLowerCase().includes(query) ||
        (agent.description || '').toLowerCase().includes(query) ||
        (agent.type || '').toLowerCase().includes(query) ||
        agent.prompt.toLowerCase().includes(query),
    );
  });
  // Signal para manejar confirmación de eliminación
  readonly agentToDelete = signal<Agent | null>(null);

  readonly isLoading = computed(() => this.agentQuery.isLoading());
  readonly error = computed(() => this.agentQuery.error());

  /**
   * Muestra el diálogo de confirmación para eliminar
   */
  confirmDelete(agent: Agent): void {
    this.agentToDelete.set(agent);
  }

  /**
   * Cancela la eliminación
   */
  cancelDelete(): void {
    this.agentToDelete.set(null);
  }

  /**
   * Elimina un agente
   */
  async deleteAgent(): Promise<void> {
    const agent = this.agentToDelete();
    if (!agent) return;

    try {
      await this.agentDelete.mutateAsync(agent.id);
    } catch (error) {
      console.error('Error al eliminar agente:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    }
  }

  refresh(): void {
    this.agentQuery.refetch();
  }
  /**
   * Método helper para truncar texto (TODO: Convertir a pipe, seguramente haya uno)
   */
  truncate(text: string | undefined, maxLength: number): string {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  }

  toolsCount(agent: Agent): number {
    return agent.integrations?.length ?? 0;
  }
}
