import type {
  ApiFlow,
  ApiFlowEdge,
  ApiFlowNode,
  ApiFlowSession,
  CanvasEdge,
  CanvasNode,
  Flow,
  FlowSession,
} from '../../models/flow.types';

export class FlowMapper {
  static toDomain(apiFlow: ApiFlow): Flow {
    return {
      id: apiFlow.id,
      name: apiFlow.name,
      description: apiFlow.description,
      isActive: apiFlow.is_active,
      createdAt: new Date(apiFlow.created_at),
      updatedAt: new Date(apiFlow.updated_at),
    };
  }

  static toApi(flow: Partial<Flow>): Partial<ApiFlow> {
    const result: Partial<ApiFlow> = {};
    if (flow.name !== undefined) result.name = flow.name;
    if (flow.description !== undefined) result.description = flow.description;
    if (flow.isActive !== undefined) result.is_active = flow.isActive;
    return result;
  }

  /**
   * Convert an API node to a CanvasNode.
   * serverId and localId are both set to String(node.id) for loaded nodes.
   */
  static nodeToCanvas(apiNode: ApiFlowNode): CanvasNode {
    return {
      localId: String(apiNode.id),
      serverId: apiNode.id,
      nodeType: apiNode.node_type,
      label: apiNode.label,
      config: apiNode.config || {},
      position: { x: apiNode.position_x, y: apiNode.position_y },
      isEntry: apiNode.is_entry,
      isDirty: false,
      isNew: false,
    };
  }

  static canvasNodeToApi(node: CanvasNode): Omit<ApiFlowNode, 'id' | 'flow'> {
    return {
      node_type: node.nodeType,
      label: node.label,
      config: node.config,
      position_x: node.position.x,
      position_y: node.position.y,
      is_entry: node.isEntry,
    };
  }

  /**
   * Convert an API edge to a CanvasEdge.
   * sourceLocalId/targetLocalId are set to String(nodeId) for loaded edges.
   */
  static edgeToCanvas(apiEdge: ApiFlowEdge): CanvasEdge {
    return {
      localId: String(apiEdge.id),
      serverId: apiEdge.id,
      sourceLocalId: String(apiEdge.source_node),
      targetLocalId: String(apiEdge.target_node),
      conditionBranch: apiEdge.condition_branch || '',
      order: apiEdge.order || 0,
      isDirty: false,
      isNew: false,
    };
  }

  static canvasEdgeToApi(
    edge: CanvasEdge,
    sourceServerId: number,
    targetServerId: number
  ): Omit<ApiFlowEdge, 'id' | 'flow'> {
    return {
      source_node: sourceServerId,
      target_node: targetServerId,
      condition_branch: edge.conditionBranch,
      order: edge.order,
    };
  }

  static sessionToDomain(apiSession: ApiFlowSession): FlowSession {
    return {
      id: apiSession.id,
      flow: apiSession.flow,
      thread: apiSession.thread,
      currentNode: apiSession.current_node,
      status: apiSession.status,
      variables: apiSession.variables || {},
      startedAt: new Date(apiSession.started_at),
      updatedAt: new Date(apiSession.updated_at),
    };
  }
}
