import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AgentService } from '../../core/services/agent.service';
import { Agent, NewAgent } from '../../models/agent.types';
import { form, Field, validateStandardSchema } from '@angular/forms/signals';
import { injectMutation, injectQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { lastValueFrom } from 'rxjs';
import { z } from 'zod';
import { ToolService } from '../../core/services/tool.service';
import { Tool } from '../../models/tool.types';
import { RouterLink } from '@angular/router';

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
  prompt: z.string().min(1, 'El prompt es requerido'),
  integrations: z.array(z.number()).min(1, 'Debes seleccionar al menos un tool').default([]),
});

type PromptMode = 'advanced' | 'helper';

type AgentFormModel = {
  name: string;
  type: string;
  description: string;
  skills: string;
  examples: string;
  output: string;
  prompt: string;
  integrations: number[];
  translate_to_user_language?: boolean;
  guardrails_enabled?: boolean;
  input_guardrail_instructions?: string;
  output_guardrail_instructions?: string;
  sensitive_topic_response?: string;
  low_confidence_response?: string;
};

type PromptHelperModel = {
  role: string;
  objective: string;
  context: string;
  constraints: string;
  tone: string;
  examples: string;
  outputFormat: string;
};

/**
 * Componente de formulario de agentes
 * Migrado desde agent-form.tsx usando Reactive Forms y Zod
 */
@Component({
  selector: 'app-agent-form',
  standalone: true,
  imports: [CommonModule, Field, RouterLink],
  templateUrl: './agent-form.component.html',
  styleUrls: ['./agent-form.component.css'],
})
export class AgentFormComponent  {
  private readonly agentService = inject(AgentService);
  private readonly toolService = inject(ToolService);
  private readonly queryClient = inject(QueryClient);

  readonly agentId = input<string | null>(null);
  readonly mode = computed(() => (this.agentId() ? 'edit' : 'create'));
  readonly voiceRoute = computed(() =>
    this.agentId() ? ['/app/agents', this.agentId(), 'voice'] : null
  );

  readonly agentSaved = output();
  readonly cancelled = output<void>();

  readonly query = injectQuery(() => ({
    queryKey: ['agents', this.agentId()],
    enabled: !!this.agentId(),
    queryFn: () => lastValueFrom(this.agentService.getAgentById(this.agentId()!)),
  }));

  readonly toolsQuery = injectQuery(() => ({
    queryKey: ['tools'],
    queryFn: () => lastValueFrom(this.toolService.getTools()),
  }));

  readonly mutation = injectMutation(() => ({
    mutationFn: async (agent: NewAgent) => {
      const id = this.agentId();
      if (id) {
        return lastValueFrom(this.agentService.updateAgent({ ...agent, id }));
      }
      return lastValueFrom(this.agentService.createAgent(agent));
    },
    onSuccess: () => {
      this.queryClient.invalidateQueries({ queryKey: ['agents', this.agentId()] });
      this.queryClient.invalidateQueries({ queryKey: ['agents'] });
      this.agentSaved.emit();
      this.resetForm();
    },
  }));

  readonly isLoading = computed(() => this.mutation.isPending());
  readonly error = computed(() => this.mutation.error());
  readonly errorMessage = computed(() => {
    const err = this.error();
    if (!err) {
      return null;
    }

    return this.extractErrorMessage(err);
  });
  readonly agent = computed<Agent | null>(() => this.query.data() || null);

  readonly availableTools = computed<Tool[]>(() => this.toolsQuery.data() || []);
  readonly isLoadingTools = computed(() => this.toolsQuery.isLoading());
  readonly loadToolsError = computed(() => this.toolsQuery.error());
  readonly loadToolsErrorMessage = computed(() => {
    const error = this.loadToolsError();
    if (!error) {
      return null;
    }

    return this.extractErrorMessage(error);
  });

  readonly toolsSearchTerm = signal('');
  readonly showToolOptions = signal(false);
  readonly promptMode = signal<PromptMode>('advanced');

  readonly promptHelperModel = signal<PromptHelperModel>({
    role: '',
    objective: '',
    context: '',
    constraints: '',
    tone: '',
    examples: '',
    outputFormat: '',
  });

  readonly agentModel = signal<AgentFormModel>({
    name: '',
    type: '',
    description: '',
    skills: '',
    examples: '',
    output: '',
    prompt: '',
    integrations: [],
  });

  readonly form = form(this.agentModel, (schemaPath) => {
    validateStandardSchema(schemaPath, newAgentSchema);
  });

  readonly selectedTools = computed(() => {
    const selected = new Set(this.agentModel().integrations);
    return this.availableTools().filter((tool) => selected.has(tool.id));
  });

  readonly filteredTools = computed(() => {
    const search = this.toolsSearchTerm().trim().toLowerCase();
    const selected = new Set(this.agentModel().integrations);
    const available = this.availableTools().filter((tool) => !selected.has(tool.id));

    if (!search) {
      return available.slice(0, 40);
    }

    return available
      .filter((tool) => this.formatToolLabel(tool).toLowerCase().includes(search))
      .slice(0, 40);
  });

  readonly promptPreview = computed(() => this.buildPromptFromHelper(this.promptHelperModel()));


  constructor() {
    effect(() => {
      const agent = this.agent();
      if (agent && this.mode() === 'edit' && agent.id) {
        this.populateForm(agent);
      }
    });
  }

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
    this.toolsSearchTerm.set('');
  }

  updateField<K extends keyof AgentFormModel>(field: K, value: AgentFormModel[K]): void {
    this.agentModel.update(current => ({ ...current, [field]: value }));
  }

  updatePromptHelperField<K extends keyof PromptHelperModel>(
    field: K,
    value: PromptHelperModel[K]
  ): void {
    this.promptHelperModel.update((current) => ({
      ...current,
      [field]: value,
    }));
  }

  setPromptMode(mode: PromptMode): void {
    this.promptMode.set(mode);
  }

  onToolsSearchChange(value: string): void {
    this.toolsSearchTerm.set(value);
    this.showToolOptions.set(true);
  }

  onToolsInputBlur(): void {
    setTimeout(() => this.showToolOptions.set(false), 120);
  }

  selectTool(tool: Tool, event: MouseEvent): void {
    event.preventDefault();
    const selected = this.agentModel().integrations;
    if (selected.includes(tool.id)) {
      return;
    }

    this.updateField('integrations', [...selected, tool.id]);
    this.toolsSearchTerm.set('');
    this.showToolOptions.set(true);
  }

  removeTool(toolId: number, event: MouseEvent): void {
    event.preventDefault();
    this.updateField(
      'integrations',
      this.agentModel().integrations.filter((id) => id !== toolId)
    );
  }

  clearAllTools(event: MouseEvent): void {
    event.preventDefault();
    this.updateField('integrations', []);
  }

  generatePromptFromHelper(): void {
    this.updateField('prompt', this.promptPreview());
  }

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

  getErrorsForField(fieldName: keyof AgentFormModel): string[] {
    const fieldAccessor = this.form[fieldName];
    if (!fieldAccessor) {
      return [];
    }

    const field = fieldAccessor();
    return field.errors().map((err) => err.message || '') || [];
  }

  onCancel(): void {
    this.resetForm();
    this.cancelled.emit();
  }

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
    this.promptHelperModel.set({
      role: '',
      objective: '',
      context: '',
      constraints: '',
      tone: '',
      examples: '',
      outputFormat: '',
    });
    this.promptMode.set('advanced');
    this.toolsSearchTerm.set('');
    this.showToolOptions.set(false);
  }

  get isLoadingAgent(): boolean {
    return this.query.isLoading() && this.mode() === 'edit';
  }

  get loadError(): Error | null {
    return this.query.error() || null;
  }

  formatToolLabel(tool: Tool): string {
    if (!tool.integration) {
      return `${tool.name} (#${tool.id})`;
    }

    return `${tool.name} - ${tool.integration} (#${tool.id})`;
  }

  private buildPromptFromHelper(helper: PromptHelperModel): string {
    const sections = [
      { title: 'Rol', value: helper.role },
      { title: 'Objetivo', value: helper.objective },
      { title: 'Contexto', value: helper.context },
      { title: 'Restricciones', value: helper.constraints },
      { title: 'Estilo de respuesta', value: helper.tone },
      { title: 'Formato de salida', value: helper.outputFormat },
      { title: 'Ejemplos', value: helper.examples },
    ].filter((section) => section.value.trim().length > 0);

    if (!sections.length) {
      return '';
    }

    return sections
      .map((section) => `## ${section.title}\n${section.value.trim()}`)
      .join('\n\n');
  }

  private extractErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const apiMessage = this.extractApiMessage(error.error);
      if (apiMessage) {
        return apiMessage;
      }

      if (error.status === 0) {
        return 'No se pudo conectar con la API. Verifica red/CORS y vuelve a intentar.';
      }

      return `Error HTTP ${error.status}: ${error.message}`;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No fue posible completar la acción';
  }

  private extractApiMessage(payload: unknown): string | null {
    if (typeof payload === 'string' && payload.trim()) {
      return payload.trim();
    }

    if (!payload || typeof payload !== 'object') {
      return null;
    }

    const data = payload as Record<string, unknown>;

    const detail = data['detail'];
    if (typeof detail === 'string' && detail.trim()) {
      return detail.trim();
    }

    const nonFieldErrors = data['non_field_errors'];
    if (Array.isArray(nonFieldErrors)) {
      const firstError = nonFieldErrors.find(
        (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
      );
      if (firstError) {
        return firstError.trim();
      }
    }

    for (const [field, value] of Object.entries(data)) {
      if (typeof value === 'string' && value.trim()) {
        return `${field}: ${value.trim()}`;
      }

      if (Array.isArray(value)) {
        const firstError = value.find(
          (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0
        );
        if (firstError) {
          return `${field}: ${firstError.trim()}`;
        }
      }
    }

    return null;
  }
}
