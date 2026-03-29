import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CdkDrag, CdkDragPlaceholder, CdkDropList } from '@angular/cdk/drag-drop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMessageSquare,
  lucideGitBranch,
  lucideZap,
  lucideBot,
} from '@ng-icons/lucide';
import { NODE_TYPE_DEFS, type NodeTypeDef } from '../../../models/flow.types';

@Component({
  selector: 'app-node-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkDrag, CdkDragPlaceholder, CdkDropList, NgIcon],
  providers: [
    provideIcons({ lucideMessageSquare, lucideGitBranch, lucideZap, lucideBot }),
  ],
  template: `
    <aside
      cdkDropList
      id="palette-list"
      [cdkDropListData]="nodeTypes"
      [cdkDropListConnectedTo]="['canvas-list']"
      [cdkDropListSortingDisabled]="true"
      class="flex w-48 flex-col gap-1 border-r border-border bg-card p-3 overflow-y-auto"
    >
      <h3 class="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Tipos de nodo
      </h3>
      @for (def of nodeTypes; track def.type) {
        <div
          cdkDrag
          [cdkDragData]="def"
          class="flex cursor-grab items-center gap-2.5 rounded-md border px-3 py-2 text-sm font-medium select-none active:cursor-grabbing"
          [class]="def.colorClass"
        >
          <ng-icon [name]="def.icon" size="16" class="shrink-0" />
          {{ def.label }}
          <ng-template cdkDragPlaceholder>
            <div class="h-9 w-full rounded-md border-2 border-dashed border-border"></div>
          </ng-template>
        </div>
      }

      <div class="mt-4 border-t border-border pt-3">
        <p class="text-xs text-muted-foreground leading-relaxed">
          Arrastra un nodo al canvas para añadirlo al flujo.
        </p>
      </div>
    </aside>
  `,
})
export class NodePaletteComponent {
  readonly nodeTypes: NodeTypeDef[] = NODE_TYPE_DEFS;
}
