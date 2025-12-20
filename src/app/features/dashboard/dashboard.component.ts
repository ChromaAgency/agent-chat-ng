import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { KpiCardComponent, KpiCardData } from './components/kpi-card.component';
import { VisitorsChartComponent } from './components/visitors-chart.component';
import { DataTableComponent } from './components/data-table.component';

/**
 * Dashboard Component
 * Main dashboard with KPIs, charts, and data tables
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, KpiCardComponent, VisitorsChartComponent, DataTableComponent],
  template: `
    <div class="container mx-auto p-6">
      <!-- KPI Cards Grid -->
      <div class="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        @for (kpi of kpiData; track kpi.title) {
          <app-kpi-card [data]="kpi" />
        }
      </div>

      <!-- Visitors Chart -->
      <div class="mb-8">
        <app-visitors-chart />
      </div>

      <!-- Data Table -->
      <div>
        <app-data-table />
      </div>
    </div>
  `,
})
export class DashboardComponent {
  kpiData: KpiCardData[] = [
    {
      title: 'Total Revenue',
      value: '$1,250.00',
      change: '+12.5%',
      trend: 'up',
      description: 'Trending up this month',
      subtitle: 'Visitors for the last 6 months',
    },
    {
      title: 'New Customers',
      value: '1,234',
      change: '-20%',
      trend: 'down',
      description: 'Down 20% this period',
      subtitle: 'Acquisition needs attention',
    },
    {
      title: 'Active Accounts',
      value: '45,678',
      change: '+12.5%',
      trend: 'up',
      description: 'Strong user retention',
      subtitle: 'Engagement exceed targets',
    },
    {
      title: 'Growth Rate',
      value: '4.5%',
      change: '+4.5%',
      trend: 'up',
      description: 'Steady performance increase',
      subtitle: 'Meets growth projections',
    },
  ];
}
