import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ToolService } from '../../core/services/tool.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import {
  TOOL_INTEGRATIONS,
  Tool,
  ToolIntegration,
  ToolWritePayload,
} from '../../models/tool.types';

type ToolFormState = {
  name: string;
  description: string;
  integration: string;
  parametersJson: string;
};

@Component({
  selector: 'app-tool-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <form (ngSubmit)="onSubmit()" class="qa-form" #toolForm="ngForm">
      @if (isLoadingTool()) {
        <div class="qa-empty">
          <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
          <p class="text-muted-foreground text-sm">Cargando tool...</p>
        </div>
      } @else {
        @if (formError()) {
          <div class="qa-error max-w-none">{{ formError() }}</div>
        }
        @if (isViewer()) {
          <div class="border-border rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-800">
            Rol viewer: solo lectura en este workspace.
          </div>
        }
        @if (!hasWorkspace()) {
          <div class="border-border rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-800">
            Selecciona un workspace para poder crear tools.
          </div>
        }

        <section class="qa-form-section">
          <h2 class="qa-form-section-title">Identidad</h2>
          <div class="qa-field">
            <label for="name" class="qa-label">Nombre <span class="required">*</span></label>
            <input
              id="name"
              name="name"
              type="text"
              required
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().name"
              (ngModelChange)="updateField('name', $event)"
              class="qa-input"
              placeholder="Ej: Slots de citas"
            />
          </div>
          <div class="qa-field">
            <label for="description" class="qa-label">Descripción</label>
            <textarea
              id="description"
              name="description"
              rows="3"
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().description"
              (ngModelChange)="updateField('description', $event)"
              class="qa-textarea"
              placeholder="Describe qué hace esta tool"
            ></textarea>
          </div>
          <div class="qa-field">
            <label for="integration" class="qa-label">Integración</label>
            <select
              id="integration"
              name="integration"
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().integration"
              (ngModelChange)="updateField('integration', $event)"
              class="qa-select"
            >
              <option value="">custom (sin integración)</option>
              @for (integration of integrations; track integration) {
                <option [value]="integration">{{ integration }}</option>
              }
            </select>
          </div>
        </section>

        <section class="qa-form-section">
          <h2 class="qa-form-section-title">Parámetros</h2>
          <div class="qa-field">
            <label for="parametersJson" class="qa-label">JSON Schema <span class="required">*</span></label>
            <textarea
              id="parametersJson"
              name="parametersJson"
              rows="14"
              required
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().parametersJson"
              (ngModelChange)="updateField('parametersJson', $event)"
              class="qa-textarea font-mono text-[12px]"
              placeholder='{"type":"object","properties":{}}'
            ></textarea>
            <p class="qa-hint">Debe ser un objeto JSON válido compatible con JSON Schema.</p>
          </div>
        </section>

        <div class="qa-form-actions">
          <button type="button" class="qa-btn-secondary" (click)="onCancel()">Volver</button>
          @if (!isViewer()) {
            <button
              type="submit"
              [disabled]="isSaving() || !toolForm.valid"
              class="qa-btn-primary"
            >
              {{ isSaving() ? 'Guardando...' : isEditMode() ? 'Actualizar tool' : 'Crear tool' }}
            </button>
          }
        </div>
      }
    </form>
  `,
})
export class ToolFormComponent {
  private readonly toolService = inject(ToolService);
  private readonly workspaceService = inject(WorkspaceService);

  readonly toolId = input<string | null>(null);
  readonly toolSaved = output<Tool>();
  readonly cancelled = output<void>();

  readonly integrations = TOOL_INTEGRATIONS;

  readonly formData = signal<ToolFormState>({
    name: '',
    description: '',
    integration: '',
    parametersJson: this.defaultParametersJson(),
  });

  readonly isLoadingTool = signal(false);
  readonly isSaving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly isEditMode = computed(() => !!this.toolId());
  readonly hasWorkspace = computed(() => !!this.workspaceService.activeWorkspaceId());
  readonly canWrite = computed(() => this.workspaceService.activeWorkspace()?.role !== 'viewer');
  readonly isViewer = computed(() => !this.canWrite());

  constructor() {
    effect(() => {
      const toolId = this.toolId();
      if (!toolId) {
        this.resetForm();
        return;
      }

      void this.loadTool(toolId);
    });
  }

  updateField<K extends keyof ToolFormState>(field: K, value: ToolFormState[K]): void {
    this.formData.update((current) => ({
      ...current,
      [field]: value,
    }));
  }

  onCancel(): void {
    this.cancelled.emit();
  }

  async onSubmit(): Promise<void> {
    if (this.isViewer()) {
      return;
    }

    const name = this.formData().name.trim();
    if (!name) {
      this.formError.set('El nombre es obligatorio.');
      return;
    }

    const parsedParameters = this.parseParameters(this.formData().parametersJson);
    if (!parsedParameters) {
      return;
    }

    const rawIntegration = this.formData().integration;
    const normalizedIntegration = this.normalizeIntegration(rawIntegration);
    if (rawIntegration.trim() && !normalizedIntegration) {
      return;
    }

    const payload: ToolWritePayload = {
      name,
      description: this.formData().description.trim(),
      parameters: parsedParameters,
      integration: normalizedIntegration,
    };

    this.isSaving.set(true);
    this.formError.set(null);

    try {
      const toolId = this.toolId();
      const saved = toolId
        ? await firstValueFrom(this.toolService.updateTool(toolId, payload))
        : await firstValueFrom(this.toolService.createTool(payload));

      this.toolSaved.emit(saved);
    } catch (error: unknown) {
      this.formError.set(this.getErrorMessage(error));
    } finally {
      this.isSaving.set(false);
    }
  }

  private async loadTool(toolId: string): Promise<void> {
    this.isLoadingTool.set(true);
    this.formError.set(null);

    try {
      const tool = await firstValueFrom(this.toolService.getToolById(toolId));
      this.formData.set({
        name: tool.name,
        description: tool.description,
        integration: tool.integration || '',
        parametersJson: JSON.stringify(tool.parameters ?? {}, null, 2),
      });
    } catch (error: unknown) {
      this.formError.set(this.getErrorMessage(error));
    } finally {
      this.isLoadingTool.set(false);
    }
  }

  private parseParameters(rawJson: string): Record<string, unknown> | null {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        this.formError.set('Parameters debe ser un objeto JSON.');
        return null;
      }

      return parsed as Record<string, unknown>;
    } catch {
      this.formError.set('Parameters contiene JSON invalido.');
      return null;
    }
  }

  private normalizeIntegration(value: string): ToolIntegration | null {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }

    if (TOOL_INTEGRATIONS.includes(trimmed as ToolIntegration)) {
      return trimmed as ToolIntegration;
    }

    this.formError.set('Integration no es valida para esta API.');
    return null;
  }

  private defaultParametersJson(): string {
    return JSON.stringify(
      {
        type: 'object',
        properties: {},
      },
      null,
      2
    );
  }

  private resetForm(): void {
    this.formError.set(null);
    this.formData.set({
      name: '',
      description: '',
      integration: '',
      parametersJson: this.defaultParametersJson(),
    });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const detail = error.error?.detail;
      if (typeof detail === 'string') {
        return detail;
      }

      if (error.status === 403) {
        return 'No tienes permisos para realizar esta accion en el workspace activo.';
      }

      if (error.status === 404) {
        return 'La tool no existe en el workspace activo.';
      }

      if (error.status === 400 && typeof error.error === 'object' && error.error !== null) {
        const firstFieldError = Object.values(error.error as Record<string, unknown>)
          .flatMap((value) => (Array.isArray(value) ? value : [value]))
          .find((value) => typeof value === 'string');

        if (typeof firstFieldError === 'string') {
          return firstFieldError;
        }
      }

      return error.message || 'No se pudo guardar la tool.';
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'No se pudo guardar la tool.';
  }
}
