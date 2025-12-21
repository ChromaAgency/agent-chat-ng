import { Component, OnInit, inject, input, output, effect, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AgentService } from '../../core/services/agent.service';
import { Agent, NewAgent } from '../../models/agent.types';
import { form, Field, validateStandardSchema } from '@angular/forms/signals'
import { injectMutation, injectQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { z } from 'zod';

/**
 * Esquemas de validación Zod para formularios de Agentes
 * Se integran con Angular Reactive Forms
 */

/**
 * Esquema para crear un nuevo agente
 */
export const newAgentSchema = z.object({
  name: z
    .string()
    .min(1, 'El nombre es requerido')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  type: z.string().optional(),
  description: z.string().optional(),
  skills: z.string().optional(),
  examples: z.string().optional(),
  output: z.string().optional(),
  prompt: z
    .string()
    .min(1, 'El prompt es requerido')
    ,
  integrations: z.array(z.number()).optional().default([]),
});

/**
 * Componente de formulario de agentes
 * Migrado desde agent-form.tsx usando Reactive Forms y Zod
 */
@Component({
  selector: 'app-agent-form',
  standalone: true,
  imports: [CommonModule, Field],
  templateUrl: './agent-form.component.html',
  styleUrls: ['./agent-form.component.css'],
})
export class AgentFormComponent  {
  // Inyecciones
  private readonly agentService = inject(AgentService);
  private readonly queryClient = inject(QueryClient)
  query = injectQuery(() => ({
    queryKey: ['agents', this.agentId()],
    queryFn: () =>{ 
      this.agentService.loadAgent(this.agentId()!);
      return lastValueFrom(this.agentService.getAgent());
    },
  }))

  mutation = injectMutation(() => ({
    mutationFn: async (agent: NewAgent) => {
      const id = this.agentId();
      if (!id) {
        return lastValueFrom(await this.agentService.createAgent(agent))
      }
      return lastValueFrom(await this.agentService.updateAgent({
        ...agent,
        id,
      }));
    },
    onSuccess: () => {
      this.queryClient.invalidateQueries({ queryKey: ['agents', this.agentId()] })
      this.queryClient.invalidateQueries({ queryKey: ['agents'] })
      this.agentSaved.emit();
      this.resetForm();
    },
  }))
  // Inputs
  readonly agentId = input<string | null>(null);
  readonly mode = computed(() => {
    return this.agentId() ? 'edit' : 'create';
  });

  // Outputs
  readonly agentSaved = output();
  readonly cancelled = output<void>();

  // Estados de carga y error
  readonly isLoading = computed(() => this.mutation.isPending());
  readonly error = computed(() => this.mutation.error());

  readonly agent = computed<Agent | null>(() => this.query.data() || null);
  
  // Signal-based Form (single object containing all form state)
  readonly agentModel = signal<Required<NewAgent>>({
    name: '',
    type: '',
    description: '',
    skills: '',
    examples: '',
    output: '',
    prompt: '',
    integrations: [] as number[] ,
  });
  readonly form = form(this.agentModel, (schemaPath)=> {
    validateStandardSchema(schemaPath, newAgentSchema);
  });


  /**
   * Resource para obtener un agente específico por ID
   * Se actualiza automáticamente cuando cambia agentIdRequest
   */

  constructor() {
    // Efecto para cargar el agente cuando cambia el agentId
    effect(() => {
      const id = this.agentId();
      if (id && this.mode() === 'edit') {
        this.agentService.loadAgent(id);
      }
    });

    // Efecto para poblar el formulario cuando se carga un agente
    effect(() => {
      if (this.agent() && this.mode() === 'edit' && this.agent()!.id) {
        this.populateForm(this.agent()!);
      }
    });
  }

  /**
   * Puebla el formulario con datos de un agente existente
   */
  private populateForm(agent: Agent): void {
    this.agentModel.set({
      name: agent.name,
      type: agent.type || '',
      description: agent.description || '',
      skills: agent.skills || '',
      examples: agent.examples || '',
      output: agent.output || '',
      prompt: agent.prompt,
      integrations: agent.integrations || [],
    });
  }

  /**
   * Actualiza un campo específico del formulario
   */
  updateField<K extends keyof ReturnType<typeof this.agentModel>>(field: K, value: ReturnType<typeof this.agentModel>[K]): void {
    this.agentModel.update(current => ({ ...current, [field]: value }));
  }

  /**
   * Maneja el envío del formulario
   */
  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.form().valid()) {
      return;
    }

    try {
      this.mutation.mutate(this.agentModel());

    } catch (error) {
      console.error('Error al guardar agente:', error);
    }
  }

  getErrorsForField(fieldName: string): string[] {
    const field = this.form[fieldName as keyof NewAgent]();
    return field.errors().map(err => err.message || '') || [];  
  }

  /**
   * Maneja la cancelación del formulario
   */
  onCancel(): void {
    this.resetForm();
    this.cancelled.emit();
  }

  /**
   * Resetea el formulario
   */
  private resetForm(): void {
    this.agentModel.set({
      name: '',
      type: '',
      description: '',
      skills: '',
      examples: '',
      output: '',
      prompt: '',
      integrations: [],
    });
  }

  /**
   * Métodos helper para acceder a los estados del resource
   */
  get isLoadingAgent(): boolean {
    return this.query.isLoading();
  }

  get loadError(): Error | null {
    return this.query.error() || null;
  }
}
