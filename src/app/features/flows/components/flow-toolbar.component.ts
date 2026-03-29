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
    <div class="flex h-12 items-center gap-3 border-b border-border bg-card px-4">
      <!-- Back button -->
      <button
        class="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm hover:bg-accent transition-colors"
        (click)="back.emit()"
      >
        <ng-icon name="lucideArrowLeft" size="14" />
        Volver
      </button>

      <!-- Flow name input -->
      <input
        type="text"
        class="h-8 rounded-md border border-input bg-background px-3 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-ring min-w-50"
        [value]="flowName()"
        (input)="flowNameChange.emit($any($event.target).value)"
        placeholder="Nombre del flujo"
      />

      <input
        type="text"
        class="h-8 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-1 focus:ring-ring min-w-70"
        [value]="flowDescription()"
        (input)="flowDescriptionChange.emit($any($event.target).value)"
        placeholder="Descripción del flujo"
      />

      <!-- Active toggle -->
      <label class="flex items-center gap-2 cursor-pointer select-none text-sm">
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
        <span class="text-muted-foreground">{{ isActive() ? 'Activo' : 'Inactivo' }}</span>
      </label>

      <div class="flex-1"></div>

      <!-- Error message -->
      @if (saveError()) {
        <div class="flex items-center gap-1.5 text-destructive text-xs">
          <ng-icon name="lucideCircleAlert" size="14" />
          {{ saveError() }}
        </div>
      }

      <!-- Unsaved indicator -->
      @if (hasUnsavedChanges() && !isSaving()) {
        <span class="text-xs text-muted-foreground">Cambios sin guardar</span>
      }

      <!-- Assign channels -->
      <button
        class="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm hover:bg-accent transition-colors"
        (click)="assignChannels.emit()"
      >
        <ng-icon name="lucideLink" size="14" />
        Canales
      </button>

      @if (canViewSessions()) {
        <button
          class="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 text-sm hover:bg-accent transition-colors"
          (click)="viewSessions.emit()"
        >
          <ng-icon name="lucideClock3" size="14" />
          Sesiones
        </button>
      }

      <!-- Save button -->
      <button
        class="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-60"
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
