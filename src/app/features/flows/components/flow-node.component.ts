import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMessageSquare,
  lucideGitBranch,
  lucideZap,
  lucideBot,
  lucideStar,
  lucideTrash2,
  lucideCopy,
} from '@ng-icons/lucide';
import type { CanvasNode, ConditionConfig } from '../../../models/flow.types';
import { NODE_TYPE_DEFS } from '../../../models/flow.types';
import { getNodeHeight, getOutputPorts, NODE_WIDTH } from '../services/flow-canvas.state';

@Component({
  selector: 'app-flow-node',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgIcon],
  providers: [
    provideIcons({
      lucideMessageSquare,
      lucideGitBranch,
      lucideZap,
      lucideBot,
      lucideStar,
      lucideTrash2,
      lucideCopy,
    }),
  ],
  templateUrl: './flow-node.component.html',
})
export class FlowNodeComponent {
  node = input.required<CanvasNode>();
  isSelected = input<boolean>(false);

  dragStart = output<{ localId: string; mouseX: number; mouseY: number }>();
  portMouseDown = output<{ localId: string; portId: string }>();
  portMouseUp = output<{ localId: string; portId: string }>();
  nodeSelect = output<string>();
  delete = output<string>();
  duplicate = output<string>();
  markEntry = output<string>();

  readonly NODE_WIDTH = NODE_WIDTH;

  get def() {
    return NODE_TYPE_DEFS.find((d) => d.type === this.node().nodeType) ?? NODE_TYPE_DEFS[0];
  }

  get nodeHeight(): number {
    return getNodeHeight(this.node());
  }

  get outputPorts(): string[] {
    return getOutputPorts(this.node());
  }

  /** Short config preview for the card body. */
  preview(): string {
    const node = this.node();
    const config = node.config as Record<string, unknown>;
    if (node.nodeType === 'message') {
      const content = String(config['content'] ?? '').trim();
      return content || 'Sin contenido';
    }
    if (node.nodeType === 'condition') {
      const branches = (config['branches'] as unknown[] | undefined)?.length ?? 0;
      return `${branches} rama${branches === 1 ? '' : 's'}`;
    }
    if (node.nodeType === 'action') {
      return String(config['action_type'] ?? 'acción').replaceAll('_', ' ');
    }
    if (node.nodeType === 'agent') {
      return String(config['agent_mode'] ?? 'agente').replaceAll('_', ' ');
    }
    return '';
  }

  get portLabel(): (portId: string) => string {
    return (portId: string) => {
      if (portId === 'output') return '';
      if (portId === 'default') return 'Default';
      const config = this.node().config as Partial<ConditionConfig>;
      const branch = config.branches?.find((b) => b.branch_id === portId);
      return branch ? portId : portId;
    };
  }

  onHeaderMouseDown(event: MouseEvent): void {
    event.stopPropagation();
    this.dragStart.emit({
      localId: this.node().localId,
      mouseX: event.clientX,
      mouseY: event.clientY,
    });
  }

  onPortMouseDown(event: MouseEvent, portId: string): void {
    event.stopPropagation();
    event.preventDefault();
    this.portMouseDown.emit({ localId: this.node().localId, portId });
  }

  onPortMouseUp(event: MouseEvent, portId: string): void {
    event.stopPropagation();
    event.preventDefault();
    this.portMouseUp.emit({ localId: this.node().localId, portId });
  }

  onNodeClick(event: MouseEvent): void {
    event.stopPropagation();
    this.nodeSelect.emit(this.node().localId);
  }
}
