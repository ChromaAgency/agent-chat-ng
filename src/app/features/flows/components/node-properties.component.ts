import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  OnChanges,
  output,
  signal,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideTrash2,
  lucideStar,
  lucidePlus,
  lucideX,
} from '@ng-icons/lucide';
import type {
  AgentConfig,
  CanvasNode,
  ConditionBranch,
  ConditionConfig,
  MessageConfig,
} from '../../../models/flow.types';
import { CONDITION_OPERATORS, NODE_TYPE_DEFS } from '../../../models/flow.types';
import { AgentService } from '../../../core/services/agent.service';

@Component({
  selector: 'app-node-properties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgIcon],
  providers: [provideIcons({ lucideTrash2, lucideStar, lucidePlus, lucideX })],
  templateUrl: './node-properties.component.html',
})
export class NodePropertiesComponent implements OnChanges {
  node = input.required<CanvasNode>();

  nodeUpdated = output<Partial<CanvasNode> & { localId: string }>();
  markEntry = output<string>();
  deleteNode = output<string>();

  private agentService = inject(AgentService);

  readonly operators = CONDITION_OPERATORS;
  readonly tokenUserName = '{{user.name}}';
  readonly tokenMessage = '{{message}}';
  agents = computed(() => this.agentService.agents());

  // Local editable copies
  label = signal('');
  msgConfig = signal<MessageConfig>({
    message_type: 'text',
    content: '',
    wait_for_response: true,
    media_url: '',
  });
  condConfig = signal<ConditionConfig>({ branches: [], default_branch: 'default' });
  actionType = signal<'set_variable' | 'http_request'>('set_variable');
  setVarConfig = signal({ scope: 'session' as 'session' | 'user', key: '', value: '' });
  httpConfig = signal({
    method: 'GET' as string,
    url: '',
    headers: '{}',
    body: '',
    response_variable: '',
    timeout_seconds: 10,
  });
  agentConfig = signal<AgentConfig>({ agent_mode: 'transfer_full', agent_id: null });

  get def() {
    return NODE_TYPE_DEFS.find((d) => d.type === this.node().nodeType);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['node']) {
      this.initFromNode(this.node());
    }
  }

  private initFromNode(node: CanvasNode): void {
    this.label.set(node.label);
    const cfg = node.config as any;

    switch (node.nodeType) {
      case 'message':
        this.msgConfig.set({
          message_type: cfg.message_type || 'text',
          content: cfg.content || '',
          wait_for_response: cfg.wait_for_response ?? true,
          media_url: cfg.media_url || '',
        });
        break;
      case 'condition':
        this.condConfig.set({
          branches: cfg.branches ? JSON.parse(JSON.stringify(cfg.branches)) : [],
          default_branch: cfg.default_branch || 'default',
        });
        break;
      case 'action':
        if (cfg.action_type === 'http_request') {
          this.actionType.set('http_request');
          this.httpConfig.set({
            method: cfg.method || 'GET',
            url: cfg.url || '',
            headers: JSON.stringify(cfg.headers || {}, null, 2),
            body: cfg.body || '',
            response_variable: cfg.response_variable || '',
            timeout_seconds: cfg.timeout_seconds || 10,
          });
        } else {
          this.actionType.set('set_variable');
          this.setVarConfig.set({
            scope: cfg.scope || 'session',
            key: cfg.key || '',
            value: cfg.value || '',
          });
        }
        break;
      case 'agent':
        this.agentConfig.set({
          agent_mode: cfg.agent_mode || 'transfer_full',
          agent_id: cfg.agent_id ?? null,
          response_variable: cfg.response_variable || '',
        });
        break;
    }
  }

  private buildConfig(): Record<string, unknown> {
    switch (this.node().nodeType) {
      case 'message':
        return { ...this.msgConfig() };
      case 'condition':
        return { ...this.condConfig() };
      case 'action':
        if (this.actionType() === 'http_request') {
          let headers: Record<string, string> = {};
          try { headers = JSON.parse(this.httpConfig().headers); } catch {}
          return { action_type: 'http_request', ...this.httpConfig(), headers };
        }
        return { action_type: 'set_variable', ...this.setVarConfig() };
      case 'agent':
        return { ...this.agentConfig() };
      default:
        return {};
    }
  }

  emit(): void {
    this.nodeUpdated.emit({
      localId: this.node().localId,
      label: this.label(),
      config: this.buildConfig(),
    });
  }

  private eventValue(event: Event): string {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
    return target?.value ?? '';
  }

  updateMessageTypeFromEvent(event: Event): void {
    const value = this.eventValue(event);
    const messageType =
      value === 'image' || value === 'audio' || value === 'video' || value === 'document'
        ? value
        : 'text';
    this.msgConfig.update((c) => ({ ...c, message_type: messageType }));
    this.emit();
  }

  updateMessageContentFromEvent(event: Event): void {
    this.msgConfig.update((c) => ({ ...c, content: this.eventValue(event) }));
    this.emit();
  }

  updateMessageMediaUrlFromEvent(event: Event): void {
    this.msgConfig.update((c) => ({ ...c, media_url: this.eventValue(event) }));
    this.emit();
  }

  updateConditionDefaultBranchFromEvent(event: Event): void {
    this.condConfig.update((c) => ({ ...c, default_branch: this.eventValue(event) }));
    this.emit();
  }

  updateActionTypeFromEvent(event: Event): void {
    const value = this.eventValue(event);
    this.actionType.set(value === 'http_request' ? 'http_request' : 'set_variable');
    this.emit();
  }

  updateSetVarScopeFromEvent(event: Event): void {
    const value = this.eventValue(event);
    this.setVarConfig.update((c) => ({ ...c, scope: value === 'user' ? 'user' : 'session' }));
    this.emit();
  }

  updateSetVarKeyFromEvent(event: Event): void {
    this.setVarConfig.update((c) => ({ ...c, key: this.eventValue(event) }));
    this.emit();
  }

  updateSetVarValueFromEvent(event: Event): void {
    this.setVarConfig.update((c) => ({ ...c, value: this.eventValue(event) }));
    this.emit();
  }

  updateHttpMethodFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, method: this.eventValue(event) }));
    this.emit();
  }

  updateHttpUrlFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, url: this.eventValue(event) }));
    this.emit();
  }

  updateHttpHeadersFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, headers: this.eventValue(event) }));
    this.emit();
  }

  updateHttpBodyFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, body: this.eventValue(event) }));
    this.emit();
  }

  updateHttpResponseVariableFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, response_variable: this.eventValue(event) }));
    this.emit();
  }

  updateWaitForResponseFromEvent(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.msgConfig.update((c) => ({ ...c, wait_for_response: !!target?.checked }));
    this.emit();
  }

  // ---- Condition helpers ----

  addBranch(): void {
    const cfg = this.condConfig();
    const idx = cfg.branches.length;
    const newBranch: ConditionBranch = {
      branch_id: `branch_${idx}`,
      conditions: [{ variable: '{{message}}', operator: 'contains', value: '' }],
      logic: 'AND',
    };
    this.condConfig.set({ ...cfg, branches: [...cfg.branches, newBranch] });
    this.emit();
  }

  removeBranch(idx: number): void {
    const cfg = this.condConfig();
    const branches = cfg.branches.filter((_, i) => i !== idx);
    this.condConfig.set({ ...cfg, branches });
    this.emit();
  }

  addCondition(branchIdx: number): void {
    const cfg = this.condConfig();
    const branches = [...cfg.branches];
    branches[branchIdx] = {
      ...branches[branchIdx],
      conditions: [
        ...branches[branchIdx].conditions,
        { variable: '{{message}}', operator: 'contains', value: '' },
      ],
    };
    this.condConfig.set({ ...cfg, branches });
    this.emit();
  }

  removeCondition(branchIdx: number, condIdx: number): void {
    const cfg = this.condConfig();
    const branches = [...cfg.branches];
    branches[branchIdx] = {
      ...branches[branchIdx],
      conditions: branches[branchIdx].conditions.filter((_, i) => i !== condIdx),
    };
    this.condConfig.set({ ...cfg, branches });
    this.emit();
  }

  updateConditionField(
    branchIdx: number,
    condIdx: number,
    field: string,
    value: string
  ): void {
    const cfg = this.condConfig();
    const branches = [...cfg.branches];
    const conditions = [...branches[branchIdx].conditions];
    conditions[condIdx] = { ...conditions[condIdx], [field]: value };
    branches[branchIdx] = { ...branches[branchIdx], conditions };
    this.condConfig.set({ ...cfg, branches });
    this.emit();
  }

  updateBranchLogic(branchIdx: number, logic: 'AND' | 'OR'): void {
    const cfg = this.condConfig();
    const branches = [...cfg.branches];
    branches[branchIdx] = { ...branches[branchIdx], logic };
    this.condConfig.set({ ...cfg, branches });
    this.emit();
  }

  updateAgentResponseVariable(value: string): void {
    this.agentConfig.update((config) => ({
      ...config,
      response_variable: value,
    }));
    this.emit();
  }

  updateAgentId(value: string): void {
    const parsedValue = value === '' || value == null ? null : Number(value);
    this.agentConfig.update((config) => ({
      ...config,
      agent_id: Number.isFinite(parsedValue as number) ? (parsedValue as number) : null,
    }));
    this.emit();
  }

  updateAgentMode(value: string): void {
    const mode = value === 'single_response' ? 'single_response' : 'transfer_full';
    this.agentConfig.update((config) => ({
      ...config,
      agent_mode: mode,
    }));
    this.emit();
  }

  updateHttpTimeoutFromEvent(event: Event): void {
    const parsed = Number(this.eventValue(event));
    const timeout = Number.isFinite(parsed) && parsed > 0 ? parsed : 10;
    this.httpConfig.update((config) => ({
      ...config,
      timeout_seconds: timeout,
    }));
    this.emit();
  }
}
