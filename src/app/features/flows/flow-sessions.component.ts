import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, lastValueFrom } from 'rxjs';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowLeft,
  lucideRefreshCw,
  lucideClock3,
  lucideMessageSquare,
  lucideGitBranch,
} from '@ng-icons/lucide';
import { FlowService } from '../../core/services/flow.service';
import type { FlowSession, FlowSessionStatus } from '../../models/flow.types';

@Component({
  selector: 'app-flow-sessions',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterLink, NgIcon],
  providers: [
    provideIcons({
      lucideArrowLeft,
      lucideRefreshCw,
      lucideClock3,
      lucideMessageSquare,
      lucideGitBranch,
    }),
  ],
  templateUrl: './flow-sessions.component.html',
})
export class FlowSessionsComponent {
  id = input.required<string>();

  private readonly flowService = inject(FlowService);

  readonly sessions = signal<FlowSession[]>([]);
  readonly selectedSessionId = signal<number | null>(null);
  readonly flowName = signal<string>('');
  readonly isLoading = signal(true);
  readonly isSessionLoading = signal(false);
  readonly error = signal<string | null>(null);

  readonly selectedSession = computed(() => {
    const selectedId = this.selectedSessionId();
    if (selectedId == null) return null;
    return this.sessions().find((session) => session.id === selectedId) ?? null;
  });

  constructor() {
    effect(() => {
      const flowId = Number(this.id());
      if (!Number.isFinite(flowId) || flowId <= 0) {
        this.error.set('ID de flujo inválido.');
        this.isLoading.set(false);
        return;
      }
      this.load(flowId);
    });
  }

  async refresh(): Promise<void> {
    const flowId = Number(this.id());
    if (!Number.isFinite(flowId) || flowId <= 0) return;
    await this.load(flowId);
  }

  async selectSession(sessionId: number): Promise<void> {
    const flowId = Number(this.id());
    if (!Number.isFinite(flowId) || flowId <= 0) return;

    this.selectedSessionId.set(sessionId);
    this.isSessionLoading.set(true);
    try {
      const freshSession = await lastValueFrom(this.flowService.getSessionById(flowId, sessionId));
      this.sessions.update((sessions) =>
        sessions.map((session) =>
          session.id === freshSession.id ? freshSession : session
        )
      );
    } catch {
      // Keep existing list state if detail endpoint fails.
    } finally {
      this.isSessionLoading.set(false);
    }
  }

  statusLabel(status: FlowSessionStatus): string {
    switch (status) {
      case 'active':
        return 'Activa';
      case 'waiting':
        return 'Esperando';
      case 'completed':
        return 'Completada';
      case 'agent_handoff':
        return 'Transferida a agente';
      default:
        return status;
    }
  }

  statusClass(status: FlowSessionStatus): string {
    switch (status) {
      case 'active':
        return 'bg-blue-100 text-blue-700';
      case 'waiting':
        return 'bg-amber-100 text-amber-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'agent_handoff':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-muted text-muted-foreground';
    }
  }

  private async load(flowId: number): Promise<void> {
    this.isLoading.set(true);
    this.error.set(null);

    try {
      const [flow, sessions] = await lastValueFrom(
        forkJoin([
          this.flowService.getFlowById(flowId),
          this.flowService.getSessions(flowId),
        ])
      );

      this.flowName.set(flow.name);
      this.sessions.set(sessions);

      if (sessions.length === 0) {
        this.selectedSessionId.set(null);
      } else {
        const selected = this.selectedSessionId();
        const exists = selected != null && sessions.some((session) => session.id === selected);
        this.selectedSessionId.set(exists ? selected : sessions[0].id);
      }
    } catch (error: any) {
      this.error.set(error?.message || 'No se pudieron cargar las sesiones.');
      this.sessions.set([]);
      this.selectedSessionId.set(null);
    } finally {
      this.isLoading.set(false);
    }
  }
}
