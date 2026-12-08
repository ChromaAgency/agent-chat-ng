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
  lucideUpload,
  lucideCopy,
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
import { FlowService } from '../../../core/services/flow.service';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  FlowTokenPickerComponent,
  type FlowTokenOption,
} from './flow-token-picker.component';

const MAX_MEDIA_BYTES = 15 * 1024 * 1024;

/** Tokens the flow engine actually resolves (flows/variables.py). */
export const FLOW_TOKEN_OPTIONS: FlowTokenOption[] = [
  { label: 'message', token: '{{message}}', hint: 'Mensaje entrante' },
  { label: 'user.name', token: '{{user.name}}', hint: 'Nombre del usuario' },
  { label: 'user.external_id', token: '{{user.external_id}}', hint: 'ID externo' },
  { label: 'user.preferred_language', token: '{{user.preferred_language}}', hint: 'Idioma preferido' },
  { label: 'session.variables.', token: '{{session.variables.}}', hint: 'Completar key de sesión' },
  { label: 'user.variables.', token: '{{user.variables.}}', hint: 'Completar key de usuario' },
];

export const FLOW_VAR_KEY_OPTIONS: FlowTokenOption[] = [
  { label: 'intent', token: 'intent', hint: 'Intención detectada' },
  { label: 'city', token: 'city', hint: 'Ciudad' },
  { label: 'language', token: 'language', hint: 'Idioma' },
  { label: 'phone', token: 'phone', hint: 'Teléfono' },
  { label: 'email', token: 'email', hint: 'Email' },
];

type TokenTarget =
  | { kind: 'content' }
  | { kind: 'setVarValue' }
  | { kind: 'httpUrl' }
  | { kind: 'httpBody' }
  | { kind: 'httpResponse' }
  | { kind: 'agentResponse' }
  | { kind: 'condVar'; bi: number; ci: number }
  | { kind: 'condValue'; bi: number; ci: number };

@Component({
  selector: 'app-node-properties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgIcon, FlowTokenPickerComponent],
  providers: [
    provideIcons({
      lucideTrash2,
      lucideStar,
      lucidePlus,
      lucideX,
      lucideUpload,
      lucideCopy,
    }),
  ],
  templateUrl: './node-properties.component.html',
})
export class NodePropertiesComponent implements OnChanges {
  node = input.required<CanvasNode>();

  nodeUpdated = output<Partial<CanvasNode> & { localId: string }>();
  markEntry = output<string>();
  deleteNode = output<string>();
  duplicateNode = output<string>();

  private agentService = inject(AgentService);
  private flowService = inject(FlowService);

  readonly operators = CONDITION_OPERATORS;
  readonly tokenOptions = FLOW_TOKEN_OPTIONS;
  readonly varKeyOptions = FLOW_VAR_KEY_OPTIONS;
  readonly messageTypes = [
    { value: 'text' as const, label: 'Texto' },
    { value: 'image' as const, label: 'Img' },
    { value: 'audio' as const, label: 'Audio' },
    { value: 'video' as const, label: 'Video' },
    { value: 'document' as const, label: 'Doc' },
  ];
  readonly tokenUserName = '{{user.name}}';
  readonly tokenMessage = '{{message}}';
  agents = computed(() => this.agentService.agents());

  readonly mediaDropActive = signal(false);
  readonly mediaError = signal<string | null>(null);
  readonly mediaUploading = signal(false);
  readonly lastTokenTarget = signal<TokenTarget>({ kind: 'content' });
  private lastCaret: { start: number; end: number } | null = null;
  private lastFieldEl: HTMLInputElement | HTMLTextAreaElement | null = null;
  readonly mediaAccept = computed(() => {
    switch (this.msgConfig().message_type) {
      case 'image':
        return 'image/*';
      case 'audio':
        return 'audio/*';
      case 'video':
        return 'video/*';
      case 'document':
        return '.pdf,.doc,.docx,.txt,application/pdf';
      default:
        return 'image/*,audio/*,video/*,.pdf';
    }
  });

  // Local editable copies
  label = signal('');
  msgConfig = signal<MessageConfig>({
    message_type: 'text',
    content: '',
    wait_for_response: true,
    media_url: '',
    interactive: null,
  });
  readonly interactiveKinds = [
    { value: 'none' as const, label: 'Ninguno' },
    { value: 'buttons' as const, label: 'Botones' },
    { value: 'list' as const, label: 'Lista' },
  ];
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
    response_map: [] as Array<{ path: string; variable: string }>,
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
          interactive: cfg.interactive ?? null,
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
            response_map: Array.isArray(cfg.response_map)
              ? JSON.parse(JSON.stringify(cfg.response_map))
              : [],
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

  setMessageType(messageType: MessageConfig['message_type']): void {
    this.msgConfig.update((c) => ({ ...c, message_type: messageType }));
    this.emit();
  }

  updateMessageTypeFromEvent(event: Event): void {
    const value = this.eventValue(event);
    const messageType =
      value === 'image' || value === 'audio' || value === 'video' || value === 'document'
        ? value
        : 'text';
    this.setMessageType(messageType);
  }

  updateMessageContentFromEvent(event: Event): void {
    this.trackField(event, { kind: 'content' });
    this.msgConfig.update((c) => ({ ...c, content: this.eventValue(event) }));
    this.emit();
  }

  setInteractiveKind(kind: 'none' | 'buttons' | 'list'): void {
    if (kind === 'none') {
      this.msgConfig.update((c) => ({ ...c, interactive: null }));
    } else if (kind === 'buttons') {
      this.msgConfig.update((c) => ({
        ...c,
        wait_for_response: true,
        interactive: {
          kind: 'buttons',
          buttons: c.interactive?.buttons?.length
            ? c.interactive.buttons
            : [
                { id: 'opcion_1', title: 'Opción 1' },
                { id: 'opcion_2', title: 'Opción 2' },
              ],
        },
      }));
    } else {
      this.msgConfig.update((c) => ({
        ...c,
        wait_for_response: true,
        interactive: {
          kind: 'list',
          list: c.interactive?.list ?? {
            button_label: 'Ver opciones',
            sections: [
              {
                title: 'Menú',
                rows: [
                  { id: 'opcion_1', title: 'Opción 1', description: '' },
                  { id: 'opcion_2', title: 'Opción 2', description: '' },
                ],
              },
            ],
          },
        },
      }));
    }
    this.emit();
  }

  interactiveKind(): 'none' | 'buttons' | 'list' {
    return this.msgConfig().interactive?.kind ?? 'none';
  }

  updateButtonField(index: number, field: 'id' | 'title', event: Event): void {
    const value = this.eventValue(event);
    this.msgConfig.update((c) => {
      const buttons = [...(c.interactive?.buttons || [])];
      if (!buttons[index]) return c;
      buttons[index] = { ...buttons[index], [field]: value };
      return { ...c, interactive: { kind: 'buttons', buttons } };
    });
    this.emit();
  }

  addButton(): void {
    this.msgConfig.update((c) => {
      const buttons = [...(c.interactive?.buttons || [])];
      if (buttons.length >= 3) return c;
      const n = buttons.length + 1;
      buttons.push({ id: `opcion_${n}`, title: `Opción ${n}` });
      return { ...c, wait_for_response: true, interactive: { kind: 'buttons', buttons } };
    });
    this.emit();
  }

  removeButton(index: number): void {
    this.msgConfig.update((c) => {
      const buttons = (c.interactive?.buttons || []).filter((_, i) => i !== index);
      return {
        ...c,
        interactive: buttons.length ? { kind: 'buttons', buttons } : null,
      };
    });
    this.emit();
  }

  updateListButtonLabel(event: Event): void {
    const value = this.eventValue(event);
    this.msgConfig.update((c) => {
      const list = c.interactive?.list ?? { button_label: 'Opciones', sections: [] };
      return {
        ...c,
        interactive: { kind: 'list', list: { ...list, button_label: value } },
      };
    });
    this.emit();
  }

  updateListRow(index: number, field: 'id' | 'title' | 'description', event: Event): void {
    const value = this.eventValue(event);
    this.msgConfig.update((c) => {
      const list = c.interactive?.list;
      if (!list?.sections?.[0]) return c;
      const sections = structuredClone(list.sections);
      const rows = [...sections[0].rows];
      if (!rows[index]) return c;
      rows[index] = { ...rows[index], [field]: value };
      sections[0] = { ...sections[0], rows };
      return { ...c, interactive: { kind: 'list', list: { ...list, sections } } };
    });
    this.emit();
  }

  addListRow(): void {
    this.msgConfig.update((c) => {
      const list = c.interactive?.list ?? {
        button_label: 'Ver opciones',
        sections: [{ title: 'Menú', rows: [] }],
      };
      const sections = structuredClone(list.sections);
      if (!sections[0]) sections[0] = { title: 'Menú', rows: [] };
      if (sections[0].rows.length >= 10) return c;
      const n = sections[0].rows.length + 1;
      sections[0].rows.push({ id: `opcion_${n}`, title: `Opción ${n}`, description: '' });
      return {
        ...c,
        wait_for_response: true,
        interactive: { kind: 'list', list: { ...list, sections } },
      };
    });
    this.emit();
  }

  removeListRow(index: number): void {
    this.msgConfig.update((c) => {
      const list = c.interactive?.list;
      if (!list?.sections?.[0]) return c;
      const sections = structuredClone(list.sections);
      sections[0].rows = sections[0].rows.filter((_, i) => i !== index);
      const empty = sections[0].rows.length === 0;
      return {
        ...c,
        interactive: empty ? null : { kind: 'list', list: { ...list, sections } },
      };
    });
    this.emit();
  }

  updateMessageMediaUrlFromEvent(event: Event): void {
    this.mediaError.set(null);
    this.msgConfig.update((c) => ({ ...c, media_url: this.eventValue(event) }));
    this.emit();
  }

  clearMediaUrl(): void {
    this.mediaError.set(null);
    this.msgConfig.update((c) => ({ ...c, media_url: '' }));
    this.emit();
  }

  trackField(event: Event, target: TokenTarget): void {
    const el = event.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (!el) return;
    this.lastTokenTarget.set(target);
    this.lastFieldEl = el;
    this.lastCaret = {
      start: el.selectionStart ?? el.value.length,
      end: el.selectionEnd ?? el.value.length,
    };
  }

  insertTokenInto(target: TokenTarget, token: string): void {
    this.lastTokenTarget.set(target);
    this.lastCaret = null;
    this.lastFieldEl = null;
    this.insertToken(token);
  }

  insertToken(token: string): void {
    const target = this.lastTokenTarget();
    const apply = (current: string): string => {
      const start = this.lastCaret?.start ?? current.length;
      const end = this.lastCaret?.end ?? start;
      return `${current.slice(0, start)}${token}${current.slice(end)}`;
    };

    switch (target.kind) {
      case 'content':
        this.msgConfig.update((c) => ({ ...c, content: apply(c.content) }));
        break;
      case 'setVarValue':
        this.setVarConfig.update((c) => ({ ...c, value: apply(c.value) }));
        break;
      case 'httpUrl':
        this.httpConfig.update((c) => ({ ...c, url: apply(c.url) }));
        break;
      case 'httpBody':
        this.httpConfig.update((c) => ({ ...c, body: apply(c.body) }));
        break;
      case 'httpResponse':
        this.httpConfig.update((c) => ({ ...c, response_variable: apply(c.response_variable) }));
        break;
      case 'agentResponse':
        this.agentConfig.update((c) => ({
          ...c,
          response_variable: apply(c.response_variable || ''),
        }));
        break;
      case 'condVar':
        this.updateConditionField(target.bi, target.ci, 'variable', apply(
          this.condConfig().branches[target.bi]?.conditions[target.ci]?.variable || '',
        ));
        return;
      case 'condValue':
        this.updateConditionField(target.bi, target.ci, 'value', apply(
          this.condConfig().branches[target.bi]?.conditions[target.ci]?.value || '',
        ));
        return;
    }
    this.emit();
    queueMicrotask(() => {
      const el = this.lastFieldEl;
      if (!el) return;
      const pos = (this.lastCaret?.start ?? el.value.length) + token.length;
      el.focus();
      el.setSelectionRange(pos, pos);
      this.lastCaret = { start: pos, end: pos };
    });
  }

  applyVarKey(key: string): void {
    this.setVarConfig.update((c) => ({ ...c, key }));
    this.emit();
  }

  onMediaDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.mediaDropActive.set(true);
  }

  onMediaDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.mediaDropActive.set(false);
  }

  onMediaDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.mediaDropActive.set(false);
    this.mediaError.set(null);

    const uri = event.dataTransfer?.getData('text/uri-list')?.split('\n').find((line) => line && !line.startsWith('#'));
    if (uri?.startsWith('http')) {
      this.applyMediaUrl(uri);
      return;
    }

    const plain = event.dataTransfer?.getData('text/plain')?.trim();
    if (plain?.startsWith('http')) {
      this.applyMediaUrl(plain);
      return;
    }

    const file = event.dataTransfer?.files?.[0];
    if (file) {
      void this.readMediaFile(file);
      return;
    }

    this.mediaError.set('Soltá un archivo o una URL http(s).');
  }

  onMediaFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (!file) return;
    void this.readMediaFile(file);
  }

  private applyMediaUrl(url: string, messageType?: MessageConfig['message_type']): void {
    this.mediaError.set(null);
    this.msgConfig.update((c) => ({
      ...c,
      media_url: url,
      message_type: messageType && messageType !== 'text' ? messageType : c.message_type,
    }));
    this.emit();
  }

  private async readMediaFile(file: File): Promise<void> {
    if (file.size > MAX_MEDIA_BYTES) {
      this.mediaError.set('Máximo 15 MB. Para archivos más grandes usá una URL pública.');
      return;
    }

    const inferred = this.inferMessageType(file.type, file.name);
    this.mediaUploading.set(true);
    this.mediaError.set(null);
    try {
      const result = await firstValueFrom(this.flowService.uploadMedia(file));
      if (!result?.url) {
        throw new Error('El servidor no devolvió una URL.');
      }
      this.applyMediaUrl(result.url, inferred);
    } catch (error: unknown) {
      let message = 'No se pudo subir el archivo al servidor.';
      if (error instanceof HttpErrorResponse) {
        const detail = error.error?.detail;
        if (typeof detail === 'string' && detail) message = detail;
        else if (error.status === 0) message = 'No se pudo conectar con el servidor.';
        else if (error.message) message = error.message;
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }
      this.mediaError.set(message);
    } finally {
      this.mediaUploading.set(false);
    }
  }

  private inferMessageType(mime: string, name: string): MessageConfig['message_type'] {
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime.startsWith('video/')) return 'video';
    const lower = name.toLowerCase();
    if (/\.(png|jpe?g|gif|webp|svg)$/.test(lower)) return 'image';
    if (/\.(mp3|wav|ogg|m4a)$/.test(lower)) return 'audio';
    if (/\.(mp4|webm|mov)$/.test(lower)) return 'video';
    return 'document';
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
    this.trackField(event, { kind: 'setVarValue' });
    this.setVarConfig.update((c) => ({ ...c, value: this.eventValue(event) }));
    this.emit();
  }

  updateHttpMethodFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, method: this.eventValue(event) }));
    this.emit();
  }

  updateHttpUrlFromEvent(event: Event): void {
    this.trackField(event, { kind: 'httpUrl' });
    this.httpConfig.update((c) => ({ ...c, url: this.eventValue(event) }));
    this.emit();
  }

  updateHttpHeadersFromEvent(event: Event): void {
    this.httpConfig.update((c) => ({ ...c, headers: this.eventValue(event) }));
    this.emit();
  }

  updateHttpBodyFromEvent(event: Event): void {
    this.trackField(event, { kind: 'httpBody' });
    this.httpConfig.update((c) => ({ ...c, body: this.eventValue(event) }));
    this.emit();
  }

  updateHttpResponseVariableFromEvent(event: Event): void {
    this.trackField(event, { kind: 'httpResponse' });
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

  updateAgentResponseVariableFromEvent(event: Event): void {
    this.trackField(event, { kind: 'agentResponse' });
    this.agentConfig.update((config) => ({
      ...config,
      response_variable: this.eventValue(event),
    }));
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

  addHttpMapRow(): void {
    this.httpConfig.update((c) => ({
      ...c,
      response_map: [...c.response_map, { path: '', variable: 'session.variables.' }],
    }));
    this.emit();
  }

  updateHttpMapField(index: number, field: 'path' | 'variable', event: Event): void {
    const value = this.eventValue(event);
    this.httpConfig.update((c) => {
      const response_map = [...c.response_map];
      if (!response_map[index]) return c;
      response_map[index] = { ...response_map[index], [field]: value };
      return { ...c, response_map };
    });
    this.emit();
  }

  removeHttpMapRow(index: number): void {
    this.httpConfig.update((c) => ({
      ...c,
      response_map: c.response_map.filter((_, i) => i !== index),
    }));
    this.emit();
  }
}
