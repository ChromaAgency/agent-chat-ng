import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus, lucideRefreshCw } from '@ng-icons/lucide';
import { KpiCardComponent, KpiCardData } from './components/kpi-card.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NgIcon, KpiCardComponent],
  providers: [provideIcons({ lucidePlus, lucideRefreshCw })],
  template: `
    <div class="qa-page">
      <header class="qa-page-header">
        <div>
          <h1 class="qa-title">Operaciones</h1>
          <p class="qa-subtitle">Estado de agentes, conversaciones y canales del workspace activo</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="qa-btn-secondary">
            <ng-icon name="lucideRefreshCw" size="16" />
            Actualizar
          </button>
          <a routerLink="/app/agents/new" class="qa-btn-primary">
            <ng-icon name="lucidePlus" size="16" />
            Nuevo agente
          </a>
        </div>
      </header>

      <section class="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        @for (kpi of kpiData; track kpi.title) {
          <app-kpi-card [data]="kpi" />
        }
      </section>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section class="qa-card lg:col-span-6">
          <div class="border-border flex items-center justify-between border-b pb-4">
            <h2 class="font-heading text-lg font-semibold">Actividad reciente</h2>
            <span class="text-muted-foreground text-[11px] font-semibold">Tiempo real</span>
          </div>
          <div class="divide-border mt-1 divide-y">
            @for (event of activity; track event.time + event.agent) {
              <div class="flex items-start gap-2 py-3">
                <span
                  class="mt-2 size-2 shrink-0 rounded-full"
                  [class.bg-primary]="event.kind !== 'idle'"
                  [class.bg-[var(--qa-navy)]]="event.kind === 'handoff'"
                  [class.bg-border]="event.kind === 'idle'"
                ></span>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[var(--qa-navy-ink)] text-sm font-semibold">{{ event.agent }}</span>
                    <span class="text-muted-foreground text-[11px] font-semibold tabular-nums">{{ event.time }}</span>
                  </div>
                  <p class="text-muted-foreground mt-0.5 text-[13px]" [innerHTML]="event.detailHtml"></p>
                </div>
              </div>
            }
          </div>
        </section>

        <section class="qa-card lg:col-span-6">
          <div class="border-border flex items-center justify-between border-b pb-4">
            <h2 class="font-heading text-lg font-semibold">Agentes con más volumen</h2>
            <span class="text-muted-foreground text-[11px] font-semibold">Últimas 24h</span>
          </div>
          <div class="mt-1 overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-border border-b">
                  <th class="text-muted-foreground py-2.5 pr-3 text-xs font-semibold">Nombre</th>
                  <th class="text-muted-foreground px-3 py-2.5 text-xs font-semibold">Canal</th>
                  <th class="text-muted-foreground px-3 py-2.5 text-right text-xs font-semibold">Msgs 24h</th>
                  <th class="text-muted-foreground py-2.5 pl-3 text-right text-xs font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody class="divide-border divide-y">
                @for (row of topAgents; track row.name) {
                  <tr class="hover:bg-muted/60 transition-colors">
                    <td class="text-[var(--qa-navy-ink)] py-3 pr-3 text-sm font-medium">{{ row.name }}</td>
                    <td class="text-muted-foreground px-3 py-3 text-[13px]">{{ row.channel }}</td>
                    <td class="text-[var(--qa-navy-ink)] px-3 py-3 text-right text-sm font-medium tabular-nums">
                      {{ row.msgs }}
                    </td>
                    <td class="py-3 pl-3 text-right">
                      <span [class]="row.status === 'online' ? 'qa-status-online' : 'qa-status-idle'">
                        <span
                          class="size-1.5 rounded-full"
                          [class.bg-primary]="row.status === 'online'"
                          [class.bg-border]="row.status !== 'online'"
                        ></span>
                        {{ row.status }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class DashboardComponent {
  kpiData: KpiCardData[] = [
    { title: 'Agentes activos', value: '12', change: '+2', icon: 'bot' },
    { title: 'Conversaciones 24h', value: '1.842', change: '+8%', icon: 'chat' },
    { title: 'Canales conectados', value: '7', icon: 'hub' },
    { title: 'Latencia p95', value: '420ms', icon: 'speed' },
  ];

  activity = [
    {
      time: '14:32:08',
      agent: 'Soporte_L1',
      kind: 'tool',
      detailHtml:
        'Ejecutó tool <span class="text-foreground font-semibold">consultar_pedido_erp</span> para ticket #84920.',
    },
    {
      time: '14:29:41',
      agent: 'Triaje_Facturación',
      kind: 'handoff',
      detailHtml:
        'Handoff completado hacia <span class="text-foreground font-semibold">Especialista_Cobros</span> por discrepancia fiscal.',
    },
    {
      time: '14:24:15',
      agent: 'Ventas_Outbound',
      kind: 'tool',
      detailHtml:
        'Mensaje enviado por canal <span class="text-foreground font-semibold">WhatsApp Business</span> con cotización adjunta.',
    },
    {
      time: '14:18:52',
      agent: 'Onboarding_B2B',
      kind: 'tool',
      detailHtml:
        'Ejecutó tool <span class="text-foreground font-semibold">crear_workspace_cliente</span> en entorno Producción.',
    },
    {
      time: '14:11:03',
      agent: 'Auditoría_Compliance',
      kind: 'idle',
      detailHtml:
        'Validación de políticas PII finalizada en canal <span class="text-foreground font-semibold">Slack Interno</span>.',
    },
  ];

  topAgents = [
    { name: 'Soporte_L1', channel: 'Web Widget', msgs: '642', status: 'online' },
    { name: 'Ventas_Outbound', channel: 'WhatsApp', msgs: '418', status: 'online' },
    { name: 'Triaje_Facturación', channel: 'Email', msgs: '315', status: 'online' },
    { name: 'Onboarding_B2B', channel: 'Slack', msgs: '274', status: 'online' },
    { name: 'Auditoría_Compliance', channel: 'Slack Interno', msgs: '193', status: 'idle' },
  ];
}
