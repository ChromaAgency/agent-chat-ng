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
      class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
      (click)="close.emit()"
    >
      <div
        class="bg-card border-border w-full max-w-md rounded-lg border p-6 shadow-lg"
        (click)="$event.stopPropagation()"
      >
        <h3 class="mb-1 text-lg font-semibold">Asignar Canales</h3>
        <p class="text-muted-foreground mb-4 text-sm">
          Selecciona los canales que utilizarán este flujo.
        </p>

        @if (isLoading()) {
          <div class="py-6 text-center text-sm text-muted-foreground">Cargando canales...</div>
        } @else if (channels().length === 0) {
          <div class="py-6 text-center text-sm text-muted-foreground">No hay canales disponibles.</div>
        } @else {
          <div class="max-h-64 overflow-y-auto rounded-md border border-input">
            @for (channel of channels(); track channel.id) {
              <label
                class="flex items-center gap-3 px-4 py-3 hover:bg-accent cursor-pointer border-b last:border-b-0 border-border"
              >
                <input
                  type="checkbox"
                  class="h-4 w-4 rounded border-input"
                  [checked]="isSelected(channel.id)"
                  (change)="toggleChannel(channel.id)"
                />
                <div>
                  <div class="text-sm font-medium">{{ channel.name }}</div>
                  @if (channel.description) {
                    <div class="text-xs text-muted-foreground">{{ channel.description }}</div>
                  }
                </div>
                @if (channel.flow && channel.flow !== flowId()) {
                  <span class="ml-auto text-xs text-muted-foreground">otro flujo</span>
                }
              </label>
            }
          </div>
        }

        @if (saveError()) {
          <p class="mt-3 text-sm text-destructive">{{ saveError() }}</p>
        }

        <div class="mt-4 flex gap-3">
          <button
            class="inline-flex h-9 flex-1 items-center justify-center rounded-md border border-input bg-background px-4 text-sm hover:bg-accent"
            (click)="close.emit()"
          >
            Cancelar
          </button>
          <button
            class="inline-flex h-9 flex-1 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            [disabled]="isSaving()"
            (click)="save()"
          >
            @if (isSaving()) {
              <div class="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-r-transparent"></div>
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
    const s = new Set(this.selectedIds());
    if (s.has(channelId)) {
      s.delete(channelId);
    } else {
      s.add(channelId);
    }
    this.selectedIds.set(s);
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
        (channel) => selected.has(channel.id) && channel.flow != null && channel.flow !== flowId
      );

      if (occupiedByOtherFlow.length > 0) {
        const channelNames = occupiedByOtherFlow.map((c) => `- ${c.name}`).join('\n');
        const confirmed = window.confirm(
          `Los siguientes canales ya están asignados a otro flujo y se reasignarán:\n\n${channelNames}\n\n¿Deseas continuar?`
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
    } catch (e: any) {
      this.saveError.set(e?.message || 'Error al guardar asignación');
    } finally {
      this.isSaving.set(false);
    }
  }
}
