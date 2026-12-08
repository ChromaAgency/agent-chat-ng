import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, lastValueFrom } from 'rxjs';
import { FlowService } from '../../core/services/flow.service';
import { FlowCanvasState, getBranchOutputPorts } from './services/flow-canvas.state';
import { FlowToolbarComponent } from './components/flow-toolbar.component';
import { NodePaletteComponent } from './components/node-palette.component';
import { FlowCanvasComponent } from './components/flow-canvas.component';
import { NodePropertiesComponent } from './components/node-properties.component';
import { ChannelAssignDialogComponent } from './components/channel-assign-dialog.component';
import type { CanvasNode } from '../../models/flow.types';

@Component({
  selector: 'app-flow-builder',
  host: {
    class: 'block h-full min-h-0',
  },
  templateUrl: './flow-builder.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FlowToolbarComponent,
    NodePaletteComponent,
    FlowCanvasComponent,
    NodePropertiesComponent,
    ChannelAssignDialogComponent,
  ],
  providers: [FlowCanvasState],
})
export class FlowBuilderComponent implements OnInit {
  flowId = input<string | undefined>(undefined);

  readonly state = inject(FlowCanvasState);
  private readonly flowService = inject(FlowService);
  private readonly router = inject(Router);

  isLoading = signal(false);
  isSaving = signal(false);
  saveError = signal<string | null>(null);
  showChannelDialog = signal(false);

  ngOnInit(): void {
    const idStr = this.flowId();
    if (idStr) {
      this.loadFlow(Number(idStr));
    }
  }

  private async loadFlow(id: number): Promise<void> {
    this.isLoading.set(true);
    try {
      const [flow, nodes, edges] = await lastValueFrom(
        forkJoin([
          this.flowService.getFlowById(id),
          this.flowService.getNodes(id),
          this.flowService.getEdges(id),
        ])
      );
      this.state.loadFromServer(
        flow.id,
        flow.name,
        flow.description,
        flow.isActive,
        nodes,
        edges
      );
    } catch (e) {
      console.error('Error loading flow:', e);
    } finally {
      this.isLoading.set(false);
    }
  }

  async save(): Promise<void> {
    this.isSaving.set(true);
    this.saveError.set(null);
    try {
      await this.doSave();
    } catch (e: any) {
      this.saveError.set(e?.message || 'Error al guardar');
    } finally {
      this.isSaving.set(false);
    }
  }

  private async doSave(): Promise<void> {
    const st = this.state;
    st.normalizeConditionEdgeOrders();
    this.validateGraphBeforeSave();
    let resolvedFlowId = st.flowId();

    // 1. Create or update flow metadata
    if (!resolvedFlowId) {
      const flow = await lastValueFrom(
        this.flowService.createFlow({
          name: st.flowName(),
          description: st.flowDescription(),
          isActive: st.flowIsActive(),
        })
      );
      resolvedFlowId = flow.id;
      st.flowId.set(flow.id);
    } else {
      await lastValueFrom(
        this.flowService.updateFlow(resolvedFlowId, {
          name: st.flowName(),
          description: st.flowDescription(),
          isActive: st.flowIsActive(),
        })
      );
    }
    st.markMetadataPersisted();

    // 2. Sync nodes — build local→server ID map
    const localToServerId = new Map<string, number>();
    for (const node of st.nodes()) {
      if (node.isNew) {
        const apiNode = await lastValueFrom(
          this.flowService.createNode(resolvedFlowId, node)
        );
        const newServerId = apiNode.id!;
        localToServerId.set(node.localId, newServerId);
        st.nodes.update((nodes) =>
          nodes.map((n) =>
            n.localId === node.localId
              ? { ...n, serverId: newServerId, isNew: false, isDirty: false }
              : n
          )
        );
      } else if (node.isDirty && node.serverId) {
        await lastValueFrom(
          this.flowService.updateNode(resolvedFlowId, node.serverId, node)
        );
        localToServerId.set(node.localId, node.serverId);
        st.nodes.update((nodes) =>
          nodes.map((n) =>
            n.localId === node.localId ? { ...n, isDirty: false } : n
          )
        );
      } else if (node.serverId) {
        localToServerId.set(node.localId, node.serverId);
      }
    }

    // 3. Sync edges
    for (const edge of st.edges()) {
      const sourceId = localToServerId.get(edge.sourceLocalId);
      const targetId = localToServerId.get(edge.targetLocalId);
      if (!sourceId || !targetId) continue;

      if (edge.isNew) {
        const apiEdge = await lastValueFrom(
          this.flowService.createEdge(resolvedFlowId, sourceId, targetId, edge)
        );
        const newEdgeId = apiEdge.id!;
        st.edges.update((edges) =>
          edges.map((e) =>
            e.localId === edge.localId
              ? { ...e, serverId: newEdgeId, isNew: false, isDirty: false }
              : e
          )
        );
      } else if (edge.isDirty && edge.serverId) {
        await lastValueFrom(
          this.flowService.updateEdge(resolvedFlowId, edge.serverId, sourceId, targetId, edge)
        );
        st.edges.update((edges) =>
          edges.map((e) =>
            e.localId === edge.localId ? { ...e, isDirty: false } : e
          )
        );
      }
    }

    // 4. Delete removed edges first to avoid FK issues on node deletion.
    for (const serverId of st.deletedEdgeServerIds()) {
      await lastValueFrom(this.flowService.deleteEdge(resolvedFlowId, serverId));
    }
    st.deletedEdgeServerIds.set([]);

    // 5. Delete removed nodes
    for (const serverId of st.deletedNodeServerIds()) {
      await lastValueFrom(this.flowService.deleteNode(resolvedFlowId, serverId));
    }
    st.deletedNodeServerIds.set([]);

    this.flowService.refreshList();
  }

  private validateGraphBeforeSave(): void {
    const nodes = this.state.nodes();
    const edges = this.state.edges();
    const flowName = this.state.flowName().trim();

    if (!flowName) {
      throw new Error('El nombre del flujo es obligatorio.');
    }

    if (nodes.length === 0) {
      throw new Error('El flujo debe tener al menos un nodo.');
    }

    const entryNodes = nodes.filter((n) => n.isEntry);
    if (entryNodes.length !== 1) {
      throw new Error('Debe existir exactamente un nodo de entrada.');
    }

    const nodeById = new Map(nodes.map((n) => [n.localId, n]));
    const usedConditionBranches = new Set<string>();
    for (const edge of edges) {
      const sourceNode = nodeById.get(edge.sourceLocalId);
      const targetNode = nodeById.get(edge.targetLocalId);

      if (!sourceNode || !targetNode) {
        throw new Error('Hay conexiones con nodos inexistentes.');
      }

      const branchedPorts = this.branchPortsFor(sourceNode);
      if (!branchedPorts && edge.conditionBranch) {
        throw new Error(
          `La conexión desde "${sourceNode.label}" no puede tener rama de condición.`
        );
      }

      if (branchedPorts) {
        const validBranches = new Set(branchedPorts);
        if (!edge.conditionBranch || !validBranches.has(edge.conditionBranch)) {
          throw new Error(
            `La conexión desde "${sourceNode.label}" usa una rama inválida.`
          );
        }

        const branchKey = `${edge.sourceLocalId}:${edge.conditionBranch}`;
        if (usedConditionBranches.has(branchKey)) {
          throw new Error(
            `La rama "${edge.conditionBranch}" del nodo "${sourceNode.label}" tiene más de una conexión.`
          );
        }
        usedConditionBranches.add(branchKey);
      }
    }
  }

  private branchPortsFor(node: CanvasNode): string[] | null {
    return getBranchOutputPorts(node);
  }

  goBack(): void {
    this.router.navigate(['/app/flows']);
  }

  openChannelDialog(): void {
    this.showChannelDialog.set(true);
  }

  closeChannelDialog(): void {
    this.showChannelDialog.set(false);
  }

  goToSessions(): void {
    const flowId = this.state.flowId();
    if (!flowId) return;
    this.router.navigate(['/app/flows', flowId, 'sessions']);
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    const typing =
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      !!target?.isContentEditable;

    if ((event.key === 'Delete' || event.key === 'Backspace') && !typing) {
      event.preventDefault();
      const selectedNode = this.state.selectedNodeId();
      if (selectedNode) {
        this.state.deleteNode(selectedNode);
        return;
      }
      const selectedEdge = this.state.selectedEdgeId();
      if (selectedEdge) {
        this.state.deleteEdge(selectedEdge);
      }
    }

    if ((event.key === 'd' || event.key === 'D') && (event.metaKey || event.ctrlKey) && !typing) {
      const selectedNode = this.state.selectedNodeId();
      if (selectedNode) {
        event.preventDefault();
        this.state.duplicateNode(selectedNode);
      }
    }

    if (event.key === 'Escape') {
      this.state.selectNode(null);
      this.state.selectEdge(null);
      this.state.drawingEdge.set(null);
    }
  }
}
