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
    <section class="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 md:p-6">
      <header>
        <h1 class="text-2xl font-bold">{{ pageTitle() }}</h1>
        <p class="mt-1 text-sm text-muted-foreground">{{ pageSubtitle() }}</p>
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

  readonly pageTitle = computed(() => (this.isEditMode() ? 'Editar Tool' : 'Crear Tool'));
  readonly pageSubtitle = computed(() =>
    this.isEditMode()
      ? 'Actualiza configuracion, parameters e integration de la tool.'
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
