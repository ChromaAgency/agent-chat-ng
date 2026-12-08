import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FlowService } from '../../core/services/flow.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import type { Flow } from '../../models/flow.types';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HlmButton } from '@spartan-ng/helm/button';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucidePlus,
  lucidePencil,
  lucideCopy,
  lucideTrash2,
  lucideGitBranch,
  lucideCheckCircle,
  lucideCircle,
  lucideClock3,
  lucideSearch,
} from '@ng-icons/lucide';
import { lastValueFrom } from 'rxjs';

@Component({
  selector: 'app-flow-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, HlmButton, NgIcon],
  providers: [
    provideIcons({
      lucidePlus,
      lucidePencil,
      lucideCopy,
      lucideTrash2,
      lucideGitBranch,
      lucideCheckCircle,
      lucideCircle,
      lucideClock3,
      lucideSearch,
    }),
  ],
  templateUrl: './flow-list.component.html',
})
export class FlowListComponent {
  private flowService = inject(FlowService);
  private workspaceService = inject(WorkspaceService);
  workspaceId = computed(() => this.workspaceService.activeWorkspaceId());

  private flowQuery = injectQuery(() => ({
    queryKey: ['flows', this.workspaceId()],
    enabled: !!this.workspaceId(),
    queryFn: () => lastValueFrom(this.flowService.getFlows()),
  }));

  isLoading = computed(() => this.flowQuery.isLoading());
  error = computed(() => this.flowQuery.error());
  flows = computed(() => this.flowQuery.data() ?? []);
  readonly searchQuery = signal('');
  readonly filteredFlows = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const flows = this.flows();
    if (!query) return flows;
    return flows.filter(
      (flow) =>
        flow.name.toLowerCase().includes(query) ||
        (flow.description || '').toLowerCase().includes(query),
    );
  });

  flowToDelete = signal<Flow | null>(null);
  isDuplicating = signal<string | null>(null);

  refresh(): void {
    this.flowQuery.refetch();
  }

  confirmDelete(flow: Flow): void {
    this.flowToDelete.set(flow);
  }

  cancelDelete(): void {
    this.flowToDelete.set(null);
  }

  async deleteFlow(): Promise<void> {
    const flow = this.flowToDelete();
    if (!flow) return;
    try {
      await lastValueFrom(this.flowService.deleteFlow(flow.id));
      this.flowToDelete.set(null);
      this.refresh();
    } catch (error) {
      console.error('Error al eliminar flujo:', error);
    }
  }

  async duplicateFlow(flow: Flow): Promise<void> {
    this.isDuplicating.set(String(flow.id));
    try {
      // 1. Create a new flow
      const newFlow = await lastValueFrom(
        this.flowService.createFlow({
          name: `Copia de ${flow.name}`,
          description: flow.description,
          isActive: false,
        })
      );

      // 2. Copy nodes (track old id → new id)
      const originalNodes = await lastValueFrom(this.flowService.getNodes(flow.id));
      const idMap = new Map<string, number>(); // oldLocalId → newServerId

      for (const node of originalNodes) {
        const apiNode = await lastValueFrom(
          this.flowService.createNode(newFlow.id, {
            ...node,
            localId: crypto.randomUUID(),
            serverId: undefined,
            isNew: true,
            isDirty: false,
          })
        );
        idMap.set(node.localId, apiNode.id!);
      }

      // 3. Copy edges using new node IDs
      const originalEdges = await lastValueFrom(this.flowService.getEdges(flow.id));
      for (const edge of originalEdges) {
        const sourceId = idMap.get(edge.sourceLocalId);
        const targetId = idMap.get(edge.targetLocalId);
        if (sourceId && targetId) {
          await lastValueFrom(
            this.flowService.createEdge(newFlow.id, sourceId, targetId, {
              ...edge,
              localId: crypto.randomUUID(),
              serverId: undefined,
              isNew: true,
              isDirty: false,
            })
          );
        }
      }

      this.refresh();
    } catch (error) {
      console.error('Error al duplicar flujo:', error);
    } finally {
      this.isDuplicating.set(null);
    }
  }
}
