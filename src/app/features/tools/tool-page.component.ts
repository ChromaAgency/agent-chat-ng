import { Component, computed, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Tool } from '../../models/tool.types';
import { ToolFormComponent } from './tool-form.component';

@Component({
  selector: 'app-tool-page',
  standalone: true,
  imports: [CommonModule, ToolFormComponent],
  template: `
    <section class="qa-page max-w-4xl">
      <header class="qa-page-header">
        <div>
          <p class="qa-eyebrow">Tools</p>
          <h1 class="qa-title">{{ pageTitle() }}</h1>
          <p class="qa-subtitle">{{ pageSubtitle() }}</p>
        </div>
      </header>

      <app-tool-form
        [toolId]="id()"
        (toolSaved)="onToolSaved($event)"
        (cancelled)="goToList()"
      />
    </section>
  `,
})
export class ToolPageComponent {
  private readonly router = inject(Router);

  readonly id = input<string | null>(null);
  readonly isEditMode = computed(() => !!this.id());

  readonly pageTitle = computed(() => (this.isEditMode() ? 'Editar tool' : 'Crear tool'));
  readonly pageSubtitle = computed(() =>
    this.isEditMode()
      ? 'Actualiza configuración, parámetros e integración de la tool.'
      : 'Registra una nueva tool para usarla en tus agentes.'
  );

  async onToolSaved(tool: Tool): Promise<void> {
    if (this.id() !== String(tool.id)) {
      await this.router.navigate(['/app/tools', tool.id, 'edit']);
      return;
    }

    await this.router.navigate(['/app/tools']);
  }

  goToList(): void {
    void this.router.navigate(['/app/tools']);
  }
}
