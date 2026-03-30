import {
  Component,
  computed,
  effect,
  inject,
  input,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ChannelService } from '../../core/services/channel.service';
import { AgentService } from '../../core/services/agent.service';
import { FlowService } from '../../core/services/flow.service';
import { AuthService } from '../../core/services/auth.service';
import {
  type Channel,
  type NewChannel,
  type UpdateChannel,
  type WhatsAppEmbeddedSignupContext,
  WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY,
} from '../../models/channel.types';
import type { Agent } from '../../models/agent.types';
import type { Flow } from '../../models/flow.types';

type ChannelFormState = {
  name: string;
  channelType: string;
  channelIntegration: string;
  externalId: string;
  description: string;
  agent: string;
  flowId: string;
  accessToken: string;
  allowedDomainsInput: string;
};

@Component({
  selector: 'app-channel-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bg-card w-full rounded-lg border p-6 shadow-sm">
      @if (isLoadingChannel()) {
        <div class="flex items-center justify-center py-10">
          <div class="text-center">
            <div class="mb-3 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
            <p class="text-muted-foreground text-sm">Cargando canal...</p>
          </div>
        </div>
      } @else {
        <form (ngSubmit)="onSubmit()" #channelForm="ngForm" class="space-y-4">
          @if (formError()) {
            <div class="bg-destructive/10 text-destructive rounded-md border p-3 text-sm">
              {{ formError() }}
            </div>
          }

          <div class="grid gap-4 md:grid-cols-2">
            <div>
              <label for="name" class="mb-2 block text-sm font-medium">Nombre del Canal</label>
              <input
                id="name"
                name="name"
                type="text"
                required
                [ngModel]="formData().name"
                (ngModelChange)="updateField('name', $event)"
                class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                placeholder="Ej: Website Support"
              />
            </div>

            <div>
              <label for="agent" class="mb-2 block text-sm font-medium">Agente</label>
              <div class="relative">
                <input
                  id="agent"
                  name="agentSearch"
                  type="text"
                  [ngModel]="agentSearchTerm()"
                  (ngModelChange)="onAgentSearchChange($event)"
                  (focus)="showAgentOptions.set(true)"
                  (blur)="onAgentInputBlur()"
                  autocomplete="off"
                  placeholder="Buscar agente..."
                  class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                />

                @if (showAgentOptions()) {
                  <div class="bg-popover border-border absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border shadow-md">
                    <button
                      type="button"
                      (mousedown)="clearAgent($event)"
                      class="hover:bg-accent hover:text-accent-foreground block w-full px-3 py-2 text-left text-sm"
                    >
                      Sin agente
                    </button>

                    @if (filteredAgents().length === 0) {
                      <div class="text-muted-foreground px-3 py-2 text-sm">No hay agentes que coincidan.</div>
                    } @else {
                      @for (agent of filteredAgents(); track agent.id) {
                        <button
                          type="button"
                          (mousedown)="selectAgent(agent, $event)"
                          class="hover:bg-accent hover:text-accent-foreground block w-full px-3 py-2 text-left text-sm"
                        >
                          {{ formatAgentLabel(agent) }}
                        </button>
                      }
                    }
                  </div>
                }
              </div>

              @if (selectedAgentLabel()) {
                <p class="text-muted-foreground mt-1 text-xs">Seleccionado: {{ selectedAgentLabel() }}</p>
              }

              @if (isLoadingAgents()) {
                <p class="text-muted-foreground mt-1 text-xs">Cargando agentes...</p>
              }
            </div>
          </div>

          <div class="grid gap-4 md:grid-cols-3">
            <div>
              <label for="channelType" class="mb-2 block text-sm font-medium">Tipo de Canal</label>
              <select
                id="channelType"
                name="channelType"
                required
                [ngModel]="formData().channelType"
                (ngModelChange)="onChannelTypeChange($event)"
                class="border-input bg-background ring-offset-background focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>

            <div>
              <label for="channelIntegration" class="mb-2 block text-sm font-medium">Integración</label>
              <select
                id="channelIntegration"
                name="channelIntegration"
                required
                [ngModel]="formData().channelIntegration"
                (ngModelChange)="onChannelIntegrationChange($event)"
                class="border-input bg-background ring-offset-background focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              >
                <option value="web">Web</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="uchat">Uchat</option>
                <option value="telegram">Telegram</option>
              </select>
            </div>

            <div>
              <label for="flowId" class="mb-2 block text-sm font-medium">Flow</label>
              <div class="relative">
                <input
                  id="flowId"
                  name="flowSearch"
                  type="text"
                  [ngModel]="flowSearchTerm()"
                  (ngModelChange)="onFlowSearchChange($event)"
                  (focus)="showFlowOptions.set(true)"
                  (blur)="onFlowInputBlur()"
                  autocomplete="off"
                  placeholder="Buscar flow..."
                  class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                />

                @if (showFlowOptions()) {
                  <div class="bg-popover border-border absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border shadow-md">
                    <button
                      type="button"
                      (mousedown)="clearFlow($event)"
                      class="hover:bg-accent hover:text-accent-foreground block w-full px-3 py-2 text-left text-sm"
                    >
                      Sin flow
                    </button>

                    @if (filteredFlows().length === 0) {
                      <div class="text-muted-foreground px-3 py-2 text-sm">No hay flows que coincidan.</div>
                    } @else {
                      @for (flow of filteredFlows(); track flow.id) {
                        <button
                          type="button"
                          (mousedown)="selectFlow(flow, $event)"
                          class="hover:bg-accent hover:text-accent-foreground block w-full px-3 py-2 text-left text-sm"
                        >
                          {{ formatFlowLabel(flow) }}
                        </button>
                      }
                    }
                  </div>
                }
              </div>

              @if (selectedFlowLabel()) {
                <p class="text-muted-foreground mt-1 text-xs">Seleccionado: {{ selectedFlowLabel() }}</p>
              }

              @if (isLoadingFlows()) {
                <p class="text-muted-foreground mt-1 text-xs">Cargando flows...</p>
              }
            </div>
          </div>

          <div>
            <label for="description" class="mb-2 block text-sm font-medium">Descripción</label>
            <textarea
              id="description"
              name="description"
              rows="3"
              [ngModel]="formData().description"
              (ngModelChange)="updateField('description', $event)"
              class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              placeholder="Canal para captar conversaciones desde el sitio web"
            ></textarea>
          </div>

          @if (isWebChannel()) {
            <div class="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <h3 class="text-sm font-semibold">Configuración Web</h3>
              <p class="text-muted-foreground mt-1 text-xs">
                Se generará un snippet JS desde backend para instalarlo en tu sitio.
              </p>
              <div class="mt-3">
                <label for="allowedDomains" class="mb-2 block text-sm font-medium">Dominios permitidos</label>
                <input
                  id="allowedDomains"
                  name="allowedDomains"
                  type="text"
                  [ngModel]="formData().allowedDomainsInput"
                  (ngModelChange)="updateField('allowedDomainsInput', $event)"
                  class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  placeholder="example.com, app.example.com"
                />
              </div>
            </div>
          }

          @if (isWhatsAppChannel()) {
            <div class="rounded-lg border border-amber-400/40 bg-amber-500/10 p-4">
              <h3 class="text-sm font-semibold">WhatsApp Embedded Signup</h3>
              <p class="text-muted-foreground mt-1 text-xs">
                Este flujo está parcialmente implementado. Primero guarda el canal y luego conecta Meta.
              </p>

              <div class="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="startWhatsAppEmbeddedSignup()"
                  [disabled]="!channelId() || isStartingWhatsApp()"
                  class="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
                >
                  @if (isStartingWhatsApp()) {
                    Iniciando...
                  } @else {
                    Conectar con Meta
                  }
                </button>

                @if (!channelId()) {
                  <p class="text-muted-foreground text-xs self-center">
                    Debes crear el canal antes de iniciar signup.
                  </p>
                }
              </div>

              @if (whatsAppHint()) {
                <p class="mt-2 text-xs">{{ whatsAppHint() }}</p>
              }
            </div>
          }

          <div class="grid gap-4 md:grid-cols-2">
            <div>
              <label for="externalId" class="mb-2 block text-sm font-medium">ID Externo</label>
              <input
                id="externalId"
                name="externalId"
                type="text"
                required
                [ngModel]="formData().externalId"
                (ngModelChange)="updateField('externalId', $event)"
                class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                [placeholder]="isWebChannel() ? 'Ej: web-main' : 'ID de la plataforma'"
              />
            </div>
            <div>
              <label for="accessToken" class="mb-2 block text-sm font-medium">
                {{ isWebChannel() ? 'Embed Key (access_token)' : 'Token de Acceso' }}
              </label>
              <input
                id="accessToken"
                name="accessToken"
                type="password"
                required
                [ngModel]="formData().accessToken"
                (ngModelChange)="updateField('accessToken', $event)"
                class="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                [placeholder]="isWebChannel() ? 'Clave para inicializar /api/chat/channels/web' : 'Token de autenticación'"
              />
            </div>
          </div>

          <div class="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              (click)="onCancel()"
              class="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 text-sm hover:bg-accent hover:text-accent-foreground"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="isSaving() || !channelForm.valid"
              class="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
            >
              @if (isSaving()) {
                Guardando...
              } @else {
                {{ isEditMode() ? 'Actualizar Canal' : 'Crear Canal' }}
              }
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class ChannelFormComponent implements OnDestroy {
  private readonly channelService = inject(ChannelService);
  private readonly agentService = inject(AgentService);
  private readonly flowService = inject(FlowService);
  private readonly authService = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly channelId = input<string | null>(null);
  readonly channelSaved = output<Channel>();
  readonly cancelled = output<void>();

  readonly formData = signal<ChannelFormState>({
    name: '',
    channelType: 'public',
    channelIntegration: 'web',
    externalId: '',
    description: '',
    agent: '',
    flowId: '',
    accessToken: '',
    allowedDomainsInput: '',
  });

  readonly availableAgents = signal<Agent[]>([]);
  readonly availableFlows = signal<Flow[]>([]);
  readonly agentSearchTerm = signal('');
  readonly flowSearchTerm = signal('');
  readonly showAgentOptions = signal(false);
  readonly showFlowOptions = signal(false);
  readonly isLoadingAgents = signal(false);
  readonly isLoadingFlows = signal(false);

  readonly isSaving = signal(false);
  readonly isLoadingChannel = signal(false);
  readonly isStartingWhatsApp = signal(false);
  readonly formError = signal<string | null>(null);
  readonly whatsAppHint = signal<string | null>(null);

  readonly isEditMode = computed(() => !!this.channelId());
  readonly isWebChannel = computed(() => this.formData().channelIntegration === 'web');
  readonly isWhatsAppChannel = computed(() => this.formData().channelIntegration === 'whatsapp');

  readonly filteredAgents = computed(() => {
    const search = this.agentSearchTerm().trim().toLowerCase();
    const agents = this.availableAgents();
    if (!search) {
      return agents.slice(0, 40);
    }

    return agents
      .filter((agent) => this.formatAgentLabel(agent).toLowerCase().includes(search))
      .slice(0, 40);
  });

  readonly filteredFlows = computed(() => {
    const search = this.flowSearchTerm().trim().toLowerCase();
    const flows = this.availableFlows();
    if (!search) {
      return flows.slice(0, 40);
    }

    return flows
      .filter((flow) => this.formatFlowLabel(flow).toLowerCase().includes(search))
      .slice(0, 40);
  });

  readonly selectedAgentLabel = computed(() => {
    const selected = this.formData().agent;
    if (!selected) {
      return '';
    }

    const agent = this.availableAgents().find((entry) => String(entry.id) === selected);
    return agent ? this.formatAgentLabel(agent) : selected;
  });

  readonly selectedFlowLabel = computed(() => {
    const selected = this.formData().flowId;
    if (!selected) {
      return '';
    }

    const flow = this.availableFlows().find((entry) => String(entry.id) === selected);
    return flow ? this.formatFlowLabel(flow) : selected;
  });

  private readonly whatsAppMessageHandler = (event: MessageEvent<unknown>) => {
    if (!this.isBrowser) {
      return;
    }

    if (event.origin !== window.location.origin) {
      return;
    }

    if (!event.data || typeof event.data !== 'object') {
      return;
    }

    const payload = event.data as {
      type?: string;
      success?: boolean;
      channelId?: string;
      message?: string;
    };

    if (payload.type !== 'qc_whatsapp_signup_complete') {
      return;
    }

    const currentChannelId = this.channelId();
    const callbackChannelId = payload.channelId || currentChannelId || undefined;

    if (payload.success) {
      this.whatsAppHint.set('WhatsApp conectado correctamente. Refrescando estado del canal...');
      if (callbackChannelId) {
        void this.loadChannel(callbackChannelId);
      }
    } else {
      this.formError.set(payload.message || 'No se pudo completar WhatsApp Embedded Signup.');
    }

    sessionStorage.removeItem(WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY);
  };

  constructor() {
    effect(() => {
      const channelId = this.channelId();
      if (channelId) {
        void this.loadChannel(channelId);
      }
    });

    void this.loadSelectableData();

    if (this.isBrowser) {
      window.addEventListener('message', this.whatsAppMessageHandler);
    }
  }

  ngOnDestroy(): void {
    if (this.isBrowser) {
      window.removeEventListener('message', this.whatsAppMessageHandler);
    }
  }

  updateField<K extends keyof ChannelFormState>(field: K, value: ChannelFormState[K]): void {
    this.formData.update((current) => ({
      ...current,
      [field]: value,
    }));
  }

  onAgentSearchChange(value: string): void {
    this.agentSearchTerm.set(value);
    this.showAgentOptions.set(true);

    if (!value.trim()) {
      this.updateField('agent', '');
    }
  }

  onFlowSearchChange(value: string): void {
    this.flowSearchTerm.set(value);
    this.showFlowOptions.set(true);

    if (!value.trim()) {
      this.updateField('flowId', '');
    }
  }

  onAgentInputBlur(): void {
    setTimeout(() => this.showAgentOptions.set(false), 120);
  }

  onFlowInputBlur(): void {
    setTimeout(() => this.showFlowOptions.set(false), 120);
  }

  selectAgent(agent: Agent, event: MouseEvent): void {
    event.preventDefault();
    this.updateField('agent', String(agent.id));
    this.agentSearchTerm.set(this.formatAgentLabel(agent));
    this.showAgentOptions.set(false);
  }

  clearAgent(event: MouseEvent): void {
    event.preventDefault();
    this.updateField('agent', '');
    this.agentSearchTerm.set('');
    this.showAgentOptions.set(false);
  }

  selectFlow(flow: Flow, event: MouseEvent): void {
    event.preventDefault();
    this.updateField('flowId', String(flow.id));
    this.flowSearchTerm.set(this.formatFlowLabel(flow));
    this.showFlowOptions.set(false);
  }

  clearFlow(event: MouseEvent): void {
    event.preventDefault();
    this.updateField('flowId', '');
    this.flowSearchTerm.set('');
    this.showFlowOptions.set(false);
  }

  onChannelTypeChange(value: string): void {
    this.formData.update((current) => ({
      ...current,
      channelType: this.normalizeChannelType(value),
    }));
  }

  onChannelIntegrationChange(value: string): void {
    this.formData.update((current) => ({
      ...current,
      channelIntegration: this.normalizeChannelIntegration(value),
    }));
  }

  async onSubmit(): Promise<void> {
    this.formError.set(null);
    this.isSaving.set(true);

    try {
      const current = this.formData();
      const parsedAgent = this.parseAgentValue(current.agent);
      const parsedFlow = this.parseFlowValue(current.flowId);
      const creator = this.getCreatorFromToken();
      const externalId = current.externalId.trim();
      const accessToken = current.accessToken.trim();

      if (!externalId) {
        throw new Error('El ID Externo es obligatorio.');
      }

      if (!accessToken) {
        throw new Error('El access_token es obligatorio.');
      }

      const payloadBase: NewChannel = {
        name: current.name.trim(),
        channelType: this.normalizeChannelType(current.channelType),
        channelIntegration: this.normalizeChannelIntegration(current.channelIntegration),
        externalId,
        description: current.description.trim(),
        accessToken,
        flow: parsedFlow,
        ...(creator !== undefined ? { creator } : {}),
        ...(parsedAgent !== undefined ? { agent: parsedAgent } : {}),
        webConfig: this.isWebChannel()
          ? {
              allowedDomains: this.parseAllowedDomains(current.allowedDomainsInput),
            }
          : null,
      };

      const saved = this.channelId()
        ? await this.channelService.update({
            ...(payloadBase as UpdateChannel),
            id: this.channelId()!,
          })
        : await this.channelService.create(payloadBase);

      this.channelSaved.emit(saved);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error al guardar el canal';
      this.formError.set(message);
    } finally {
      this.isSaving.set(false);
    }
  }

  onCancel(): void {
    this.cancelled.emit();
  }

  async startWhatsAppEmbeddedSignup(): Promise<void> {
    const channelId = this.channelId();
    if (!channelId) {
      this.whatsAppHint.set('Guarda el canal para habilitar Embedded Signup.');
      return;
    }

    this.isStartingWhatsApp.set(true);
    this.formError.set(null);

    try {
      const result = await firstValueFrom(this.channelService.startWhatsAppEmbeddedSignup(channelId));

      if (this.isBrowser) {
        const context: WhatsAppEmbeddedSignupContext = {
          channelId,
          state: result.state,
          createdAt: new Date().toISOString(),
        };
        sessionStorage.setItem(WHATSAPP_SIGNUP_CONTEXT_STORAGE_KEY, JSON.stringify(context));
      }

      if (result.authorizationUrl) {
        const popup = window.open(
          result.authorizationUrl,
          'qc-whatsapp-signup',
          'popup=yes,width=520,height=760'
        );

        if (!popup) {
          this.whatsAppHint.set(
            'No se pudo abrir la ventana de Meta. Habilita popups y vuelve a intentarlo.'
          );
          return;
        }
      }

      this.whatsAppHint.set('Se abrió una ventana para continuar el signup en Meta.');
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No fue posible iniciar WhatsApp Embedded Signup.';
      this.formError.set(message);
    } finally {
      this.isStartingWhatsApp.set(false);
    }
  }

  private async loadChannel(channelId: string): Promise<void> {
    this.isLoadingChannel.set(true);
    this.formError.set(null);

    try {
      const channel = await this.channelService.getById(channelId);
      this.formData.set({
        name: channel.name,
        channelType: this.normalizeChannelType(channel.channelType),
        channelIntegration: this.normalizeChannelIntegration(channel.channelIntegration),
        externalId: channel.externalId,
        description: channel.description,
        agent: channel.agent != null ? String(channel.agent) : '',
        flowId: channel.flow != null ? String(channel.flow) : '',
        accessToken: channel.accessToken || '',
        allowedDomainsInput: (channel.webConfig?.allowedDomains ?? []).join(', '),
      });
      this.syncSelectionLabels();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo cargar el canal';
      this.formError.set(message);
    } finally {
      this.isLoadingChannel.set(false);
    }
  }

  private async loadSelectableData(): Promise<void> {
    this.isLoadingAgents.set(true);
    this.isLoadingFlows.set(true);

    const [agentsResult, flowsResult] = await Promise.allSettled([
      firstValueFrom(this.agentService.getAgents()),
      firstValueFrom(this.flowService.getFlows()),
    ]);

    if (agentsResult.status === 'fulfilled') {
      this.availableAgents.set(agentsResult.value);
    }

    if (flowsResult.status === 'fulfilled') {
      this.availableFlows.set(flowsResult.value);
    }

    this.syncSelectionLabels();

    if (agentsResult.status === 'rejected' && flowsResult.status === 'rejected') {
      this.formError.set('No fue posible cargar agentes ni flows. Intenta recargar la página.');
    }

    this.isLoadingAgents.set(false);
    this.isLoadingFlows.set(false);
  }

  private parseAllowedDomains(input: string): string[] {
    return input
      .split(',')
      .map((domain) => domain.trim())
      .filter((domain) => !!domain);
  }

  private parseAgentValue(value: string): number | string | undefined {
    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    const numeric = Number(trimmed);
    if (!Number.isNaN(numeric) && Number.isFinite(numeric)) {
      return numeric;
    }

    return trimmed;
  }

  private parseFlowValue(value: string): number | null {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  }

  private syncSelectionLabels(): void {
    const selectedAgent = this.formData().agent;
    if (selectedAgent) {
      const agent = this.availableAgents().find((entry) => String(entry.id) === selectedAgent);
      this.agentSearchTerm.set(agent ? this.formatAgentLabel(agent) : selectedAgent);
    } else {
      this.agentSearchTerm.set('');
    }

    const selectedFlow = this.formData().flowId;
    if (selectedFlow) {
      const flow = this.availableFlows().find((entry) => String(entry.id) === selectedFlow);
      this.flowSearchTerm.set(flow ? this.formatFlowLabel(flow) : selectedFlow);
    } else {
      this.flowSearchTerm.set('');
    }
  }

  formatAgentLabel(agent: Agent): string {
    return `${agent.name} (${agent.id})`;
  }

  formatFlowLabel(flow: Flow): string {
    return `${flow.name} (#${flow.id})`;
  }

  private normalizeChannelType(channelType: string): string {
    if (channelType === 'public' || channelType === 'private') {
      return channelType;
    }
    return 'public';
  }

  private normalizeChannelIntegration(channelIntegration: string): string {
    const validIntegrations = new Set(['web', 'whatsapp', 'telegram', 'uchat']);
    if (validIntegrations.has(channelIntegration)) {
      return channelIntegration;
    }

    if (channelIntegration === 'web' ) {
      return 'web';
    }

    if (channelIntegration === 'whatsapp') {
      return 'whatsapp';
    }

    if (channelIntegration === 'telegram_bot') {
      return 'telegram';
    }

    if (channelIntegration === 'slack_app') {
      return 'slack';
    }

    return 'custom';
  }

  private getCreatorFromToken(): number | string | undefined {
    const token = this.authService.getAccessToken();
    if (!token) {
      return undefined;
    }

    const parts = token.split('.');
    if (parts.length < 2) {
      return undefined;
    }

    try {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
      const payload = JSON.parse(atob(padded)) as Record<string, unknown>;
      const rawCreator = payload['user_id'] ?? payload['id'] ?? payload['sub'];

      if (typeof rawCreator === 'number' || typeof rawCreator === 'string') {
        return rawCreator;
      }
    } catch {
      return undefined;
    }

    return undefined;
  }
}
