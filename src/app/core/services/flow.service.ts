import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient, httpResource } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { FlowMapper } from '../mappers/flow.mapper';
import {
  type ApiFlowSession,
  type ApiFlow,
  type ApiFlowEdge,
  type ApiFlowNode,
  type ApiResult,
  type CanvasEdge,
  type CanvasNode,
  type Flow,
  type FlowSession,
  type NewFlow,
} from '../../models/flow.types';
import { EMPTY, expand, map, Observable, of, reduce, switchMap } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class FlowService {
  http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/flows`;

  // ---- Flow list resource ----

  readonly flowsResource = httpResource<ApiResult<ApiFlow>>(() => ({
    url: `${this.baseUrl}/`,
  }));

  readonly flows = computed<Flow[]>(() => {
    const res = this.flowsResource.value();
    return res?.results?.map(FlowMapper.toDomain) || [];
  });

  // ---- Flow CRUD ----

  getFlows(): Observable<Flow[]> {
    return this.getAllListItems<ApiFlow>(`${this.baseUrl}/`).pipe(map((items) => items.map(FlowMapper.toDomain)));
  }

  getFlowById(id: number): Observable<Flow> {
    return this.http.get<ApiFlow>(`${this.baseUrl}/${id}/`).pipe(
      map(FlowMapper.toDomain)
    );
  }

  createFlow(newFlow: NewFlow): Observable<Flow> {
    return this.http
      .post<ApiFlow>(`${this.baseUrl}/`, FlowMapper.toApi(newFlow as Partial<Flow>))
      .pipe(map(FlowMapper.toDomain));
  }

  updateFlow(id: number, data: Partial<NewFlow>): Observable<Flow> {
    return this.http
      .patch<ApiFlow>(`${this.baseUrl}/${id}/`, FlowMapper.toApi(data as Partial<Flow>))
      .pipe(map(FlowMapper.toDomain));
  }

  deleteFlow(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`);
  }

  // ---- Node CRUD ----

  getNodes(flowId: number): Observable<CanvasNode[]> {
    return this.getAllListItems<ApiFlowNode>(`${this.baseUrl}/${flowId}/nodes/`).pipe(
      map((items) => items.map(FlowMapper.nodeToCanvas))
    );
  }

  createNode(flowId: number, node: CanvasNode): Observable<ApiFlowNode> {
    return this.http.post<ApiFlowNode>(
      `${this.baseUrl}/${flowId}/nodes/`,
      FlowMapper.canvasNodeToApi(node)
    );
  }

  updateNode(flowId: number, nodeId: number, node: CanvasNode): Observable<ApiFlowNode> {
    return this.http.patch<ApiFlowNode>(
      `${this.baseUrl}/${flowId}/nodes/${nodeId}/`,
      FlowMapper.canvasNodeToApi(node)
    );
  }

  deleteNode(flowId: number, nodeId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${flowId}/nodes/${nodeId}/`);
  }

  // ---- Edge CRUD ----

  getEdges(flowId: number): Observable<CanvasEdge[]> {
    return this.getAllListItems<ApiFlowEdge>(`${this.baseUrl}/${flowId}/edges/`).pipe(
      map((items) => items.map(FlowMapper.edgeToCanvas))
    );
  }

  createEdge(
    flowId: number,
    sourceServerId: number,
    targetServerId: number,
    edge: CanvasEdge
  ): Observable<ApiFlowEdge> {
    return this.http.post<ApiFlowEdge>(
      `${this.baseUrl}/${flowId}/edges/`,
      FlowMapper.canvasEdgeToApi(edge, sourceServerId, targetServerId)
    );
  }

  updateEdge(
    flowId: number,
    edgeId: number,
    sourceServerId: number,
    targetServerId: number,
    edge: CanvasEdge
  ): Observable<ApiFlowEdge> {
    return this.http.patch<ApiFlowEdge>(
      `${this.baseUrl}/${flowId}/edges/${edgeId}/`,
      FlowMapper.canvasEdgeToApi(edge, sourceServerId, targetServerId)
    );
  }

  deleteEdge(flowId: number, edgeId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${flowId}/edges/${edgeId}/`);
  }

  // ---- Sessions (read-only) ----

  getSessions(flowId: number): Observable<FlowSession[]> {
    return this.getAllListItems<ApiFlowSession>(`${this.baseUrl}/${flowId}/sessions/`).pipe(
      map((items) => items.map(FlowMapper.sessionToDomain))
    );
  }

  getSessionById(flowId: number, sessionId: number): Observable<FlowSession> {
    return this.http
      .get<ApiFlowSession>(`${this.baseUrl}/${flowId}/sessions/${sessionId}/`)
      .pipe(map(FlowMapper.sessionToDomain));
  }

  refreshList(): void {
    this.flowsResource.reload();
  }

  /** Upload media for flow message nodes; returns a public server URL. */
  uploadMedia(file: File): Observable<{ url: string; path: string; content_type?: string | null; name?: string }> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<{ url: string; path: string; content_type?: string | null; name?: string }>(
      `${this.baseUrl}/media/upload/`,
      body,
    );
  }

  private getAllListItems<T>(url: string): Observable<T[]> {
    return this.http.get<ApiResult<T> | T[]>(url).pipe(
      switchMap((firstPage) => {
        if (Array.isArray(firstPage)) {
          return of(firstPage);
        }

        return of(firstPage).pipe(
          expand((page) => (page.next ? this.http.get<ApiResult<T>>(page.next) : EMPTY)),
          map((page) => page.results || []),
          reduce((acc, pageResults) => [...acc, ...pageResults], [] as T[])
        );
      })
    );
  }
}
