import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  ViewChild,
} from '@angular/core';
import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import type { CanvasEdge, NodeTypeDef } from '../../../models/flow.types';
import { FlowCanvasState, getPortPosition } from '../services/flow-canvas.state';
import { FlowNodeComponent } from './flow-node.component';

const ZOOM_MIN = 0.2;
const ZOOM_MAX = 3;

@Component({
  selector: 'app-flow-canvas',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FlowNodeComponent, CdkDropList],
  templateUrl: './flow-canvas.component.html',
})
export class FlowCanvasComponent {
  @ViewChild('canvasEl') canvasEl!: ElementRef<HTMLDivElement>;

  readonly state = inject(FlowCanvasState);
  readonly canEnterDropList = () => true;

  // Expose signals to template
  nodes = this.state.nodes;
  edges = this.state.edges;
  transform = this.state.transform;
  drawingEdge = this.state.drawingEdge;
  selectedEdgeId = this.state.selectedEdgeId;

  // ---- Palette drop ----

  onNodeDropped(event: CdkDragDrop<NodeTypeDef>): void {
    const def = event.item.data as NodeTypeDef;
    const rect = this.canvasEl.nativeElement.getBoundingClientRect();
    const t = this.transform();
    const worldX = (event.dropPoint.x - rect.left - t.x) / t.scale;
    const worldY = (event.dropPoint.y - rect.top - t.y) / t.scale;
    this.state.addNode(def.type, { x: worldX - 100, y: worldY - 40 });
  }

  // ---- Canvas mouse events ----

  onCanvasMouseDown(event: MouseEvent): void {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    // Only start pan if clicking on canvas background
    if (target === this.canvasEl.nativeElement || target.classList.contains('canvas-bg')) {
      this.state.selectNode(null);
      this.state.selectEdge(null);
      this.state.drawingEdge.set(null);
      const t = this.transform();
      this.state.panState.set({
        startMouse: { x: event.clientX, y: event.clientY },
        startTransform: { x: t.x, y: t.y },
      });
    }
  }

  onCanvasMouseMove(event: MouseEvent): void {
    // Pan
    const pan = this.state.panState();
    if (pan) {
      this.state.transform.update((t) => ({
        ...t,
        x: pan.startTransform.x + event.clientX - pan.startMouse.x,
        y: pan.startTransform.y + event.clientY - pan.startMouse.y,
      }));
    }

    // Node drag
    const drag = this.state.dragState();
    if (drag) {
      const t = this.transform();
      const dx = (event.clientX - drag.startMouse.x) / t.scale;
      const dy = (event.clientY - drag.startMouse.y) / t.scale;
      this.state.moveNode(drag.localId, drag.startPos.x + dx, drag.startPos.y + dy);
    }

    // Drawing edge
    if (this.state.drawingEdge()) {
      const rect = this.canvasEl.nativeElement.getBoundingClientRect();
      const t = this.transform();
      const wx = (event.clientX - rect.left - t.x) / t.scale;
      const wy = (event.clientY - rect.top - t.y) / t.scale;
      this.state.drawingEdge.update((de) => de ? { ...de, currentX: wx, currentY: wy } : null);
    }
  }

  onCanvasMouseUp(event: MouseEvent): void {
    this.state.panState.set(null);
    this.state.dragState.set(null);
    // If drawing edge and released on canvas (not a port), cancel
    if (this.state.drawingEdge()) {
      this.state.drawingEdge.set(null);
    }
  }

  onCanvasWheel(event: WheelEvent): void {
    event.preventDefault();
    const rect = this.canvasEl.nativeElement.getBoundingClientRect();
    const t = this.transform();
    const delta = event.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, t.scale * delta));
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;
    const newX = mouseX - (mouseX - t.x) * (newScale / t.scale);
    const newY = mouseY - (mouseY - t.y) * (newScale / t.scale);
    this.state.transform.set({ x: newX, y: newY, scale: newScale });
  }

  zoomIn(): void {
    this.state.transform.update((t) => ({
      ...t,
      scale: Math.min(ZOOM_MAX, t.scale * 1.2),
    }));
  }

  zoomOut(): void {
    this.state.transform.update((t) => ({
      ...t,
      scale: Math.max(ZOOM_MIN, t.scale * 0.8),
    }));
  }

  // ---- Node events ----

  onNodeDragStart(event: { localId: string; mouseX: number; mouseY: number }): void {
    const node = this.state.nodes().find((n) => n.localId === event.localId);
    if (!node) return;
    this.state.dragState.set({
      localId: event.localId,
      startMouse: { x: event.mouseX, y: event.mouseY },
      startPos: { ...node.position },
    });
  }

  onPortMouseDown(event: { localId: string; portId: string }): void {
    if (event.portId === 'input') return; // Can only start edge from output
    const node = this.state.nodes().find((n) => n.localId === event.localId);
    if (!node) return;
    const pos = getPortPosition(node, event.portId, 'output');
    this.state.drawingEdge.set({
      fromLocalId: event.localId,
      fromPortId: event.portId,
      currentX: pos.x,
      currentY: pos.y,
    });
  }

  onPortMouseUp(event: { localId: string; portId: string }): void {
    const de = this.state.drawingEdge();
    if (!de) return;
    if (event.portId !== 'input') return; // Can only end on input port
    this.state.addEdge(de.fromLocalId, de.fromPortId, event.localId);
    this.state.drawingEdge.set(null);
  }

  onNodeSelect(localId: string): void {
    this.state.selectNode(localId);
  }

  onEdgeClick(event: MouseEvent, edgeLocalId: string): void {
    event.stopPropagation();
    this.state.selectEdge(edgeLocalId);
  }

  // ---- Edge path helpers ----

  edgePath(edge: CanvasEdge): string {
    const nodes = this.state.nodes();
    const src = nodes.find((n) => n.localId === edge.sourceLocalId);
    const tgt = nodes.find((n) => n.localId === edge.targetLocalId);
    if (!src || !tgt) return '';
    const portId = edge.conditionBranch || 'output';
    const sp = getPortPosition(src, portId, 'output');
    const tp = getPortPosition(tgt, 'input', 'input');
    return this.bezier(sp.x, sp.y, tp.x, tp.y);
  }

  drawingEdgePath(): string {
    const de = this.state.drawingEdge();
    if (!de) return '';
    const node = this.state.nodes().find((n) => n.localId === de.fromLocalId);
    if (!node) return '';
    const sp = getPortPosition(node, de.fromPortId, 'output');
    return this.bezier(sp.x, sp.y, de.currentX, de.currentY);
  }

  private bezier(sx: number, sy: number, tx: number, ty: number): string {
    const cx = Math.abs(tx - sx) * 0.5 + 50;
    return `M ${sx} ${sy} C ${sx + cx} ${sy}, ${tx - cx} ${ty}, ${tx} ${ty}`;
  }

  isEdgeSelected(localId: string): boolean {
    return this.state.selectedEdgeId() === localId;
  }
}
