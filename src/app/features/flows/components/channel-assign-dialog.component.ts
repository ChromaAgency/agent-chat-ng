import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { lastValueFrom } from 'rxjs';
import { ChannelService } from '../../../core/services/channel.service';

@Component({
  selector: 'app-channel-assign-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div
      class="bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
      (click)="close.emit()"
    >
      <div
        class="border-border bg-card w-full max-w-md rounded-xl border p-6"
        (click)="$event.stopPropagation()"
      >
        <h3 class="font-heading mb-1 text-lg font-semibold text-[var(--qa-navy-ink)]">Asignar canales</h3>
        <p class="text-muted-foreground mb-4 text-sm">
          Selecciona los canales que utilizarán este flujo.
        </p>

        @if (isLoading()) {
          <div class="text-muted-foreground py-6 text-center text-sm">Cargando canales...</div>
        } @else if (channels().length === 0) {
          <div class="qa-empty border-0 bg-transparent p-4">
            <p class="text-muted-foreground text-sm">No hay canales disponibles.</p>
          </div>
        } @else {
          <div class="border-border max-h-64 overflow-y-auto rounded-xl border">
            @for (channel of channels(); track channel.id) {
              <label
                class="border-border hover:bg-muted/40 flex cursor-pointer items-center gap-3 border-b px-4 py-3 last:border-b-0"
              >
                <input
                  type="checkbox"
                  class="border-border text-primary h-4 w-4 rounded"
                  [checked]="isSelected(channel.id)"
                  (change)="toggleChannel(channel.id)"
                />
                <div class="min-w-0 flex-1">
                  <div class="truncate text-sm font-semibold text-[var(--qa-navy-ink)]">{{ channel.name }}</div>
                  @if (channel.description) {
                    <div class="text-muted-foreground truncate text-xs">{{ channel.description }}</div>
                  }
                </div>
                @if (channel.flow && channel.flow !== flowId()) {
                  <span class="text-muted-foreground shrink-0 text-xs">otro flujo</span>
                }
              </label>
            }
          </div>
        }

        @if (saveError()) {
          <p class="text-destructive mt-3 text-sm">{{ saveError() }}</p>
        }

        <div class="mt-5 flex gap-2">
          <button type="button" class="qa-btn-secondary flex-1" (click)="close.emit()">Cancelar</button>
          <button
            type="button"
            class="qa-btn-primary flex-1 disabled:opacity-60"
            [disabled]="isSaving()"
            (click)="save()"
          >
            @if (isSaving()) {
              <div class="h-4 w-4 animate-spin rounded-full border-2 border-white border-r-transparent"></div>
            }
            Guardar
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ChannelAssignDialogComponent implements OnInit {
  flowId = input<number | null>(null);
  close = output<void>();

  private channelService = inject(ChannelService);

  channels = computed(() => this.channelService.channels());
  isLoading = computed(() => this.channelService.channelsResource.isLoading());
  isSaving = signal(false);
  saveError = signal<string | null>(null);

  /** Channel IDs currently selected in the dialog */
  private selectedIds = signal<Set<string>>(new Set());
  private hasInitializedSelection = signal(false);

  constructor() {
    effect(() => {
      if (this.hasInitializedSelection()) return;

      const flowId = this.flowId();
      const channels = this.channels();
      const loading = this.isLoading();

      if (flowId == null || loading) return;

      const initial = new Set(
        channels
          .filter((c) => c.flow != null && c.flow === flowId)
          .map((c) => c.id)
      );

      this.selectedIds.set(initial);
      this.hasInitializedSelection.set(true);
    });
  }

  ngOnInit(): void {
    // Selection is initialized reactively once channel data is loaded.
  }

  isSelected(channelId: string): boolean {
    return this.selectedIds().has(channelId);
  }

  toggleChannel(channelId: string): void {
    const next = new Set(this.selectedIds());
    if (next.has(channelId)) next.delete(channelId);
    else next.add(channelId);
    this.selectedIds.set(next);
  }

  async save(): Promise<void> {
    const flowId = this.flowId();
    if (!flowId) {
      this.saveError.set('Guarda el flujo antes de asignar canales.');
      return;
    }

    this.isSaving.set(true);
    this.saveError.set(null);

    try {
      const selected = this.selectedIds();
      const allChannels = this.channels();
      const occupiedByOtherFlow = allChannels.filter(
        (channel) => selected.has(channel.id) && channel.flow != null && channel.flow !== flowId,
      );

      if (occupiedByOtherFlow.length > 0) {
        const channelNames = occupiedByOtherFlow.map((c) => `- ${c.name}`).join('\n');
        const confirmed = window.confirm(
          `Los siguientes canales ya están asignados a otro flujo y se reasignarán:\n\n${channelNames}\n\n¿Deseas continuar?`,
        );
        if (!confirmed) {
          this.isSaving.set(false);
          return;
        }
      }

      for (const channel of allChannels) {
        const shouldAssign = selected.has(channel.id);
        const isCurrentlyAssigned = channel.flow === flowId;
        if (shouldAssign && !isCurrentlyAssigned) {
          await lastValueFrom(this.channelService.assignFlow(channel.id, flowId));
        } else if (!shouldAssign && isCurrentlyAssigned) {
          await lastValueFrom(this.channelService.assignFlow(channel.id, null));
        }
      }

      this.channelService.refresh();
      this.close.emit();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error al guardar asignación';
      this.saveError.set(message);
    } finally {
      this.isSaving.set(false);
    }
  }
}
