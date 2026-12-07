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
    <div class="rounded-lg border bg-card p-6 shadow-sm">
      @if (isLoadingTool()) {
        <div class="flex items-center justify-center py-10">
          <div class="text-center">
            <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-current border-r-transparent"></div>
            <p class="text-sm text-muted-foreground">Cargando tool...</p>
          </div>
        </div>
      } @else {
        <form (ngSubmit)="onSubmit()" class="space-y-4" #toolForm="ngForm">
          @if (formError()) {
            <div class="rounded-md border bg-destructive/10 p-3 text-sm text-destructive">
              {{ formError() }}
            </div>
          }

          @if (isViewer()) {
            <div class="rounded-md border bg-amber-500/10 p-3 text-sm text-amber-700">
              Tienes rol viewer en este workspace. Solo puedes ver esta informacion.
            </div>
          }

          @if (!hasWorkspace()) {
            <div class="rounded-md border bg-amber-500/10 p-3 text-sm text-amber-700">
              No hay workspace activo. Selecciona un workspace para poder crear tools.
            </div>
          }

          <div>
            <label for="name" class="mb-2 block text-sm font-medium">Nombre</label>
            <input
              id="name"
              name="name"
              type="text"
              required
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().name"
              (ngModelChange)="updateField('name', $event)"
              class="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Ej: Slots de citas"
            />
          </div>

          <div>
            <label for="description" class="mb-2 block text-sm font-medium">Descripcion</label>
            <textarea
              id="description"
              name="description"
              rows="3"
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().description"
              (ngModelChange)="updateField('description', $event)"
              class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="Describe que hace esta tool"
            ></textarea>
          </div>

          <div>
            <label for="integration" class="mb-2 block text-sm font-medium">Integration</label>
            <select
              id="integration"
              name="integration"
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().integration"
              (ngModelChange)="updateField('integration', $event)"
              class="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">custom (sin integration)</option>
              @for (integration of integrations; track integration) {
                <option [value]="integration">{{ integration }}</option>
              }
            </select>
          </div>

          <div>
            <label for="parametersJson" class="mb-2 block text-sm font-medium">Parameters (JSON)</label>
            <textarea
              id="parametersJson"
              name="parametersJson"
              rows="12"
              required
              [disabled]="isViewer() || isSaving()"
              [ngModel]="formData().parametersJson"
              (ngModelChange)="updateField('parametersJson', $event)"
              class="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs"
              placeholder='{"type":"object","properties":{}}'
            ></textarea>
            <p class="mt-1 text-xs text-muted-foreground">
              Debe ser un objeto JSON valido compatible con JSON Schema.
            </p>
          </div>

          <div class="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              class="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 text-sm hover:bg-accent hover:text-accent-foreground"
              (click)="onCancel()"
            >
              Volver
            </button>
            @if (!isViewer()) {
              <button
                type="submit"
                [disabled]="isSaving() || !toolForm.valid"
                class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
              >
                {{ isSaving() ? 'Guardando...' : isEditMode() ? 'Actualizar Tool' : 'Crear Tool' }}
              </button>
            }
          </div>
        </form>
      }
    </div>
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
