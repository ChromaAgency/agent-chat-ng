import { Component, inject, signal, computed, Signal, effect, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AgentService } from '../../core/services/agent.service';
import { Agent } from '../../models/agent.types';

/**
 * Componente para listar todos los agentes
 * Utiliza httpResource y Signals para gestión de estado reactiva
 */
@Component({
  selector: 'app-agent-list',
  imports: [CommonModule, RouterLink],
  templateUrl: './agent-list.component.html',
  styleUrls: ['./agent-list.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgentListComponent {
  private readonly agentService = inject(AgentService);

  // Acceso directo al resource
  readonly agentsResource = this.agentService.agentsResource;
  readonly agents = this.agentService.agents;
  // Signal para manejar confirmación de eliminación
  readonly agentToDelete = signal<Agent | null>(null);

  // Estados de carga y error
  readonly isLoading = computed(() => this.agentsResource.isLoading());
  readonly error = computed(() => this.agentsResource.error());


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
      await this.agentService.deleteAgent(agent.id);
      this.agentToDelete.set(null);
    } catch (error) {
      console.error('Error al eliminar agente:', error);
      // Aquí podrías mostrar un mensaje de error al usuario
    }
  }

  refresh(): void {
    this.agentsResource.reload();
  }
  /**
   * Método helper para truncar texto (TODO: Convertir a pipe, seguramente haya uno)
   */
  truncate(text: string | undefined, maxLength: number): string {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
  }
}
