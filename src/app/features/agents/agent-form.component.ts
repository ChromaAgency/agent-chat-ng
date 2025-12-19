import { Component, OnInit, inject, input, output, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AgentService } from '../../core/services/agent.service';
import { newAgentSchema, zodFieldValidator } from '../../validators/agent.validators';
import { Agent, NewAgent } from '../../models/agent.types';
import { z } from 'zod';
import { httpResource } from '@angular/common/http';

/**
 * Componente de formulario de agentes
 * Migrado desde agent-form.tsx usando Reactive Forms y Zod
 */
@Component({
  selector: 'app-agent-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './agent-form.component.html',
  styleUrls: ['./agent-form.component.css'],
})
export class AgentFormComponent implements OnInit {
  // Inyecciones
  private readonly fb = inject(FormBuilder);
  private readonly agentService = inject(AgentService);

  // Inputs
  readonly agentId = input<string | null>(null);
  readonly mode = input<'create' | 'edit'>('create');

  // Outputs
  readonly agentSaved = output<Agent>();
  readonly cancelled = output<void>();

  // Signals
  readonly isSubmitting = signal(false);
  readonly submitError = signal<string | null>(null);

  agentResource = httpResource<Agent>(() => ({
            url: `${this.agentService}/${this.agentId()}/`,
        }));
  // Reactive Form
  agentForm!: FormGroup;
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
        
        const agent = this.agentResource.value();
      if (agent && this.mode() === 'edit' && agent.id) {
        this.populateForm(agent);
      }
    });
  }

  ngOnInit(): void {
    this.initializeForm();
  }

  /**
   * Inicializa el formulario reactivo con validación Zod
   */
  private initializeForm(): void {
    this.agentForm = this.fb.group({
      name: [
        '',
        [Validators.required, zodFieldValidator(z.string().min(1).max(100))],
      ],
      type: [''],
      description: [''],
      skills: [''],
      examples: [''],
      output: [''],
      prompt: [
        '',
        [Validators.required, zodFieldValidator(z.string().min(1).max(5000))],
      ],
      integrations: [[]],
    });
  }

  /**
   * Puebla el formulario con datos de un agente existente
   */
  private populateForm(agent: Agent): void {
    this.agentForm.patchValue({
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
   * Maneja el envío del formulario
   */
  async onSubmit(): Promise<void> {
    if (this.agentForm.invalid) {
      this.agentForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.submitError.set(null);

    try {
      // Validar con Zod
      const formData = newAgentSchema.parse(this.agentForm.value);


      if (this.mode() === 'create') {
         await this.agentService.createAgent(formData);
      } else {
        const id = this.agentId();
        if (!id) {
          throw new Error('No se proporcionó un ID de agente');
        }
         await this.agentService.updateAgent({
          ...formData,
          id,
        });
      }

      this.agentForm.reset();
    } catch (error) {
      console.error('Error al guardar agente:', error);
      this.submitError.set(
        error instanceof Error ? error.message : 'Error al guardar el agente'
      );
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /**
   * Maneja la cancelación del formulario
   */
  onCancel(): void {
    this.agentForm.reset();
    this.cancelled.emit();
  }

  /**
   * Obtiene el mensaje de error para un campo
   */
  getFieldError(fieldName: string): string | null {
    const control = this.agentForm.get(fieldName);

    if (!control || !control.touched || !control.errors) {
      return null;
    }

    if (control.errors['required']) {
      return 'Este campo es requerido';
    }

    if (control.errors['zodError']) {
      return control.errors['zodError'].message;
    }

    return 'Error de validación';
  }

  /**
   * Verifica si un campo tiene errores
   */
  hasFieldError(fieldName: string): boolean {
    const control = this.agentForm.get(fieldName);
    return !!(control && control.invalid && control.touched);
  }

  /**
   * Métodos helper para acceder a los estados del resource
   */
  get isLoadingAgent(): boolean {
    return this.agentService.agentResource.isLoading();
  }

  get loadError(): Error | null {
    return this.agentService.agentResource.error() || null;
  }
}
