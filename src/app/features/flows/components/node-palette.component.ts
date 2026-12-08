import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CdkDrag, CdkDragPlaceholder, CdkDropList } from '@angular/cdk/drag-drop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMessageSquare,
  lucideGitBranch,
  lucideZap,
  lucideBot,
} from '@ng-icons/lucide';
import { NODE_TYPE_DEFS, type NodeType, type NodeTypeDef } from '../../../models/flow.types';
import { FlowCanvasState } from '../services/flow-canvas.state';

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
      class="border-border bg-card flex w-52 flex-col gap-1.5 overflow-y-auto border-r p-3"
    >
      <h3 class="text-muted-foreground mb-1 text-[11px] font-semibold tracking-wide uppercase">
        Tipos de nodo
      </h3>
      @for (def of nodeTypes; track def.type) {
        <div
          cdkDrag
          [cdkDragData]="def"
          role="button"
          tabindex="0"
          class="flex cursor-grab items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm font-semibold select-none active:cursor-grabbing"
          [class]="def.colorClass"
          (dblclick)="addAtCenter(def.type)"
          (keydown.enter)="addAtCenter(def.type)"
        >
          <ng-icon [name]="def.icon" size="16" class="shrink-0" />
          {{ def.label }}
          <ng-template cdkDragPlaceholder>
            <div class="border-border h-10 w-full rounded-xl border-2 border-dashed"></div>
          </ng-template>
        </div>
      }

      <div class="border-border mt-3 border-t pt-3">
        <p class="text-muted-foreground text-xs leading-relaxed">
          Arrastrá un nodo al canvas, o doble clic para añadirlo.
        </p>
      </div>
    </aside>
  `,
})
export class NodePaletteComponent {
  private readonly state = inject(FlowCanvasState);
  readonly nodeTypes: NodeTypeDef[] = NODE_TYPE_DEFS;

  addAtCenter(type: NodeType): void {
    const t = this.state.transform();
    // ponytail: drop near viewport center in world space
    const x = (280 - t.x) / t.scale;
    const y = (180 - t.y) / t.scale;
    const node = this.state.addNode(type, { x, y });
    this.state.selectNode(node.localId);
  }
}
