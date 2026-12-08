import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideSave,
  lucideLink,
  lucideCircleAlert,
  lucideClock3,
} from '@ng-icons/lucide';

@Component({
  selector: 'app-flow-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgIcon],
  providers: [
    provideIcons({ lucideArrowLeft, lucideSave, lucideLink, lucideCircleAlert, lucideClock3 }),
  ],
  template: `
    <div class="border-border bg-card flex h-14 items-center gap-3 border-b px-4">
      <button type="button" class="qa-btn-secondary h-9 shrink-0" (click)="back.emit()">
        <ng-icon name="lucideArrowLeft" size="14" />
        Volver
      </button>

      <input
        type="text"
        class="qa-input h-9 min-w-48 max-w-xs font-medium"
        [value]="flowName()"
        (input)="flowNameChange.emit($any($event.target).value)"
        placeholder="Nombre del flujo"
      />

      <input
        type="text"
        class="qa-input text-muted-foreground h-9 min-w-56 max-w-sm"
        [value]="flowDescription()"
        (input)="flowDescriptionChange.emit($any($event.target).value)"
        placeholder="Descripción del flujo"
      />

      <label class="flex cursor-pointer items-center gap-2 select-none">
        <div
          class="relative inline-flex h-5 w-9 cursor-pointer rounded-full transition-colors"
          [class]="isActive() ? 'bg-primary' : 'bg-muted'"
          (click)="isActiveChange.emit(!isActive())"
        >
          <span
            class="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform"
            [style.transform]="isActive() ? 'translateX(16px)' : 'translateX(2px)'"
          ></span>
        </div>
        <span class="text-muted-foreground text-sm">{{ isActive() ? 'Activo' : 'Inactivo' }}</span>
      </label>

      <div class="flex-1"></div>

      @if (saveError()) {
        <div class="text-destructive flex items-center gap-1.5 text-xs">
          <ng-icon name="lucideCircleAlert" size="14" />
          {{ saveError() }}
        </div>
      }

      @if (hasUnsavedChanges() && !isSaving()) {
        <span class="text-muted-foreground text-xs">Cambios sin guardar</span>
      }

      <button type="button" class="qa-btn-secondary h-9" (click)="assignChannels.emit()">
        <ng-icon name="lucideLink" size="14" />
        Canales
      </button>

      @if (canViewSessions()) {
        <button type="button" class="qa-btn-secondary h-9" (click)="viewSessions.emit()">
          <ng-icon name="lucideClock3" size="14" />
          Sesiones
        </button>
      }

      <button
        type="button"
        class="qa-btn-primary h-9 disabled:opacity-60"
        [disabled]="isSaving()"
        (click)="save.emit()"
      >
        @if (isSaving()) {
          <div class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-r-transparent"></div>
          Guardando...
        } @else {
          <ng-icon name="lucideSave" size="14" />
          Guardar
        }
      </button>
    </div>
  `,
})
export class FlowToolbarComponent {
  flowName = input.required<string>();
  flowDescription = input<string>('');
  isSaving = input.required<boolean>();
  isActive = input.required<boolean>();
  hasUnsavedChanges = input.required<boolean>();
  canViewSessions = input<boolean>(false);
  saveError = input<string | null>(null);

  flowNameChange = output<string>();
  flowDescriptionChange = output<string>();
  isActiveChange = output<boolean>();
  save = output<void>();
  back = output<void>();
  assignChannels = output<void>();
  viewSessions = output<void>();
}
