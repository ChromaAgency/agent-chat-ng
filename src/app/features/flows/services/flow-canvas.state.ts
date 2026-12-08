import { computed, Injectable, signal } from '@angular/core';
import type { CanvasEdge, CanvasNode, ConditionConfig, NodeType } from '../../../models/flow.types';
import { NODE_TYPE_DEFS } from '../../../models/flow.types';

export const NODE_WIDTH = 200;
export const NODE_BASE_HEIGHT = 80;
export const CONDITION_BRANCH_HEIGHT = 28;

/** Multi-output ports for branched nodes (condition / http success|error / …). */
export function getBranchOutputPorts(node: CanvasNode): string[] | null {
  if (node.nodeType === 'condition') {
    const config = node.config as Partial<ConditionConfig>;
    const branches = config.branches || [];
    const defaultBranch = config.default_branch || 'default';
    return [...branches.map((b) => b.branch_id), defaultBranch];
  }
  if (node.nodeType === 'action' && node.config?.['action_type'] === 'http_request') {
    return ['success', 'error'];
  }
  if (node.nodeType === 'validate') {
    return ['ok', 'retry'];
  }
  return null;
}

export function getNodeHeight(node: CanvasNode): number {
  const ports = getBranchOutputPorts(node);
  if (ports && ports.length > 1) {
    return Math.max(NODE_BASE_HEIGHT, 40 + ports.length * CONDITION_BRANCH_HEIGHT);
  }
  return NODE_BASE_HEIGHT;
}

export function getPortPosition(
  node: CanvasNode,
  portId: string,
  side: 'input' | 'output'
): { x: number; y: number } {
  const h = getNodeHeight(node);
  const x = side === 'input' ? node.position.x : node.position.x + NODE_WIDTH;

  const branchPorts = side === 'output' ? getBranchOutputPorts(node) : null;
  if (!branchPorts || branchPorts.length <= 1) {
    return { x, y: node.position.y + h / 2 };
  }

  const idx = branchPorts.indexOf(portId);
  if (idx === -1) return { x, y: node.position.y + h / 2 };
  const spacing = h / (branchPorts.length + 1);
  return { x, y: node.position.y + spacing * (idx + 1) };
}

export function getOutputPorts(node: CanvasNode): string[] {
  return getBranchOutputPorts(node) ?? ['output'];
}

/** Provided at FlowBuilderComponent level — fresh instance per builder session */
@Injectable()
export class FlowCanvasState {
  // Flow metadata
  flowId = signal<number | null>(null);
  flowName = signal<string>('Nuevo Flujo');
  flowDescription = signal<string>('');
  flowIsActive = signal<boolean>(true);
  private persistedMeta = signal({
    name: 'Nuevo Flujo',
    description: '',
    isActive: true,
  });

  // Graph state
  nodes = signal<CanvasNode[]>([]);
  edges = signal<CanvasEdge[]>([]);
  selectedNodeId = signal<string | null>(null);
  selectedEdgeId = signal<string | null>(null);

  // Deleted server IDs (to send DELETE on save)
  deletedNodeServerIds = signal<number[]>([]);
  deletedEdgeServerIds = signal<number[]>([]);

  // Canvas transform
  transform = signal<{ x: number; y: number; scale: number }>({ x: 0, y: 0, scale: 1 });

  // Interaction state
  drawingEdge = signal<{
    fromLocalId: string;
    fromPortId: string;
    currentX: number;
    currentY: number;
  } | null>(null);

  dragState = signal<{
    localId: string;
    startMouse: { x: number; y: number };
    startPos: { x: number; y: number };
  } | null>(null);

  panState = signal<{
    startMouse: { x: number; y: number };
    startTransform: { x: number; y: number };
  } | null>(null);

  // Computed
  selectedNode = computed(() =>
    this.nodes().find((n) => n.localId === this.selectedNodeId()) ?? null
  );

  hasUnsavedChanges = computed(() =>
    this.flowName() !== this.persistedMeta().name ||
    this.flowDescription() !== this.persistedMeta().description ||
    this.flowIsActive() !== this.persistedMeta().isActive ||
    this.nodes().some((n) => n.isDirty || n.isNew) ||
    this.edges().some((e) => e.isDirty || e.isNew) ||
    this.deletedNodeServerIds().length > 0 ||
    this.deletedEdgeServerIds().length > 0
  );

  // ---- Mutations ----

  reset(): void {
    this.flowId.set(null);
    this.flowName.set('Nuevo Flujo');
    this.flowDescription.set('');
    this.flowIsActive.set(true);
    this.persistedMeta.set({
      name: 'Nuevo Flujo',
      description: '',
      isActive: true,
    });
    this.nodes.set([]);
    this.edges.set([]);
    this.selectedNodeId.set(null);
    this.selectedEdgeId.set(null);
    this.deletedNodeServerIds.set([]);
    this.deletedEdgeServerIds.set([]);
    this.transform.set({ x: 0, y: 0, scale: 1 });
    this.drawingEdge.set(null);
    this.dragState.set(null);
    this.panState.set(null);
  }

  loadFromServer(
    flowId: number,
    name: string,
    description: string,
    isActive: boolean,
    serverNodes: CanvasNode[],
    serverEdges: CanvasEdge[]
  ): void {
    this.flowId.set(flowId);
    this.flowName.set(name);
    this.flowDescription.set(description);
    this.flowIsActive.set(isActive);
    this.persistedMeta.set({ name, description, isActive });
    this.nodes.set(serverNodes);
    this.edges.set(serverEdges);
    this.selectedNodeId.set(null);
    this.deletedNodeServerIds.set([]);
    this.deletedEdgeServerIds.set([]);
  }

  addNode(type: NodeType, position: { x: number; y: number }, isEntry = false): CanvasNode {
    const def = NODE_TYPE_DEFS.find((d) => d.type === type)!;
    const node: CanvasNode = {
      localId: crypto.randomUUID(),
      nodeType: type,
      label: def.defaultLabel,
      config: { ...def.defaultConfig },
      position,
      isEntry: isEntry || this.nodes().length === 0,
      isDirty: false,
      isNew: true,
    };
    this.nodes.update((nodes) => [...nodes, node]);
    return node;
  }

  moveNode(localId: string, x: number, y: number): void {
    this.nodes.update((nodes) =>
      nodes.map((n) =>
        n.localId === localId ? { ...n, position: { x, y }, isDirty: !n.isNew } : n
      )
    );
  }

  updateNodeData(localId: string, changes: Partial<CanvasNode>): void {
    this.nodes.update((nodes) =>
      nodes.map((n) => {
        if (n.localId !== localId) return n;
        return { ...n, ...changes, isDirty: !n.isNew };
      })
    );

    const updatedNode = this.nodes().find((n) => n.localId === localId);
    if (!updatedNode) return;

    const branchPorts = getBranchOutputPorts(updatedNode);
    if (!branchPorts) return;

    const validPorts = new Set(branchPorts);
    const removedServerIds: number[] = [];
    this.edges.update((edges) =>
      edges.filter((edge) => {
        if (edge.sourceLocalId !== localId) return true;
        if (!edge.conditionBranch) return true;
        const isValid = validPorts.has(edge.conditionBranch);
        if (!isValid && edge.serverId) {
          removedServerIds.push(edge.serverId);
        }
        return isValid;
      })
    );

    if (removedServerIds.length > 0) {
      this.deletedEdgeServerIds.update((ids) => [...ids, ...removedServerIds]);
    }

    this.recomputeConditionOrders(localId);
  }

  duplicateNode(localId: string): CanvasNode | null {
    const source = this.nodes().find((n) => n.localId === localId);
    if (!source) return null;

    const copy: CanvasNode = {
      localId: crypto.randomUUID(),
      nodeType: source.nodeType,
      label: `${source.label} (copia)`,
      config: JSON.parse(JSON.stringify(source.config ?? {})),
      position: { x: source.position.x + 40, y: source.position.y + 40 },
      isEntry: false,
      isDirty: false,
      isNew: true,
    };
    this.nodes.update((nodes) => [...nodes, copy]);
    this.selectNode(copy.localId);
    return copy;
  }

  deleteNode(localId: string): void {
    const node = this.nodes().find((n) => n.localId === localId);
    if (!node) return;

    // Remove connected edges
    const connectedEdges = this.edges().filter(
      (e) => e.sourceLocalId === localId || e.targetLocalId === localId
    );
    for (const edge of connectedEdges) {
      if (edge.serverId) {
        this.deletedEdgeServerIds.update((ids) => [...ids, edge.serverId!]);
      }
    }
    this.edges.update((edges) =>
      edges.filter((e) => e.sourceLocalId !== localId && e.targetLocalId !== localId)
    );

    if (node.serverId) {
      this.deletedNodeServerIds.update((ids) => [...ids, node.serverId!]);
    }
    this.nodes.update((nodes) => {
      const remaining = nodes.filter((n) => n.localId !== localId);
      if (!node.isEntry || remaining.length === 0 || remaining.some((n) => n.isEntry)) {
        return remaining;
      }

      const nextEntryId = remaining[0].localId;
      return remaining.map((n) =>
        n.localId === nextEntryId ? { ...n, isEntry: true, isDirty: !n.isNew } : n
      );
    });

    if (this.selectedNodeId() === localId) {
      this.selectedNodeId.set(null);
    }
  }

  selectNode(localId: string | null): void {
    this.selectedNodeId.set(localId);
    this.selectedEdgeId.set(null);
  }

  selectEdge(localId: string | null): void {
    this.selectedEdgeId.set(localId);
    this.selectedNodeId.set(null);
  }

  addEdge(
    sourceLocalId: string,
    sourcePortId: string,
    targetLocalId: string
  ): CanvasEdge | null {
    // No self-loops
    if (sourceLocalId === targetLocalId) return null;
    // No duplicate edges with same source, target and branch
    const duplicate = this.edges().find(
      (e) =>
        e.sourceLocalId === sourceLocalId &&
        e.targetLocalId === targetLocalId &&
        e.conditionBranch === (sourcePortId === 'output' ? '' : sourcePortId)
    );
    if (duplicate) return null;

    // Condition nodes can only have one edge per branch/default port.
    if (sourcePortId !== 'output') {
      const duplicatePort = this.edges().find(
        (e) =>
          e.sourceLocalId === sourceLocalId &&
          e.conditionBranch === sourcePortId
      );
      if (duplicatePort) return null;
    }

    const edge: CanvasEdge = {
      localId: crypto.randomUUID(),
      sourceLocalId,
      targetLocalId,
      conditionBranch: sourcePortId === 'output' ? '' : sourcePortId,
      order: sourcePortId === 'output' ? 0 : this.getConditionPortOrder(sourceLocalId, sourcePortId),
      isDirty: false,
      isNew: true,
    };
    this.edges.update((edges) => [...edges, edge]);
    this.recomputeConditionOrders(sourceLocalId);
    return edge;
  }

  deleteEdge(localId: string): void {
    const edge = this.edges().find((e) => e.localId === localId);
    if (!edge) return;
    if (edge.serverId) {
      this.deletedEdgeServerIds.update((ids) => [...ids, edge.serverId!]);
    }
    this.edges.update((edges) => edges.filter((e) => e.localId !== localId));
    if (this.selectedEdgeId() === localId) {
      this.selectedEdgeId.set(null);
    }
  }

  markNodeEntry(localId: string): void {
    this.nodes.update((nodes) =>
      nodes.map((n) => ({
        ...n,
        isEntry: n.localId === localId,
        isDirty: n.localId === localId ? !n.isNew : n.isDirty,
      }))
    );
  }

  markMetadataPersisted(): void {
    this.persistedMeta.set({
      name: this.flowName(),
      description: this.flowDescription(),
      isActive: this.flowIsActive(),
    });
  }

  normalizeConditionEdgeOrders(): void {
    const conditionNodeIds = this.nodes()
      .filter((node) => node.nodeType === 'condition')
      .map((node) => node.localId);

    for (const localId of conditionNodeIds) {
      this.recomputeConditionOrders(localId);
    }
  }

  private getConditionPortOrder(sourceLocalId: string, portId: string): number {
    const sourceNode = this.nodes().find((node) => node.localId === sourceLocalId);
    if (!sourceNode || sourceNode.nodeType !== 'condition') return 0;

    const config = sourceNode.config as Partial<ConditionConfig>;
    const orderedPorts = [
      ...(config.branches?.map((branch) => branch.branch_id) || []),
      config.default_branch || 'default',
    ];
    const index = orderedPorts.indexOf(portId);
    return index >= 0 ? index : 0;
  }

  private recomputeConditionOrders(sourceLocalId: string): void {
    const sourceNode = this.nodes().find((node) => node.localId === sourceLocalId);
    if (!sourceNode || sourceNode.nodeType !== 'condition') return;

    this.edges.update((edges) =>
      edges.map((edge) => {
        if (edge.sourceLocalId !== sourceLocalId) return edge;
        const nextOrder = this.getConditionPortOrder(sourceLocalId, edge.conditionBranch || 'default');
        if (edge.order === nextOrder) return edge;
        return {
          ...edge,
          order: nextOrder,
          isDirty: edge.isNew ? edge.isDirty : true,
        };
      })
    );
  }
}
