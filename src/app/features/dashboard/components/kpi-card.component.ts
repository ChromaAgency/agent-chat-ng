import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTrendingUp, lucideTrendingDown, lucideArrowUp, lucideArrowDown } from '@ng-icons/lucide';

export interface KpiCardData {
  title: string;
  value: string;
  change: string;
  trend: 'up' | 'down';
  description: string;
  subtitle: string;
}

/**
 * KPI Card Component
 * Displays key performance indicators with trend indicators
 */
@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule, NgIcon],
  providers: [
    provideIcons({ lucideTrendingUp, lucideTrendingDown, lucideArrowUp, lucideArrowDown }),
  ],
  template: `
    <div class="rounded-lg border bg-card p-6 shadow-sm transition-all hover:shadow-md">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-medium text-muted-foreground">{{ data.title }}</h3>
        <div
          class="flex items-center gap-1 text-sm"
          [class.text-green-600]="data.trend === 'up'"
          [class.text-red-600]="data.trend === 'down'"
        >
          <ng-icon
            [name]="data.trend === 'up' ? 'lucideTrendingUp' : 'lucideTrendingDown'"
            size="16"
          />
          <span class="font-medium">{{ data.change }}</span>
        </div>
      </div>

      <div class="mt-3">
        <div class="text-3xl font-bold">{{ data.value }}</div>
      </div>

      <div class="mt-4 flex items-center gap-2 text-xs">
        <div
          class="flex items-center gap-1"
          [class.text-green-600]="data.trend === 'up'"
          [class.text-red-600]="data.trend === 'down'"
        >
          <ng-icon
            [name]="data.trend === 'up' ? 'lucideArrowUp' : 'lucideArrowDown'"
            size="12"
          />
          <span class="font-medium">{{ data.description }}</span>
        </div>
      </div>

      <p class="mt-1 text-xs text-muted-foreground">{{ data.subtitle }}</p>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class KpiCardComponent {
  @Input({ required: true }) data!: KpiCardData;
}
