import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBot,
  lucideMessageSquare,
  lucideShare2,
  lucideGauge,
} from '@ng-icons/lucide';

export interface KpiCardData {
  title: string;
  value: string;
  change?: string;
  icon?: 'bot' | 'chat' | 'hub' | 'speed';
}

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule, NgIcon],
  providers: [provideIcons({ lucideBot, lucideMessageSquare, lucideShare2, lucideGauge })],
  template: `
    <div class="border-border bg-card rounded-xl border p-6">
      <div class="flex items-center justify-between">
        <span class="text-muted-foreground text-xs font-semibold tracking-wide">{{ data.title }}</span>
        <ng-icon [name]="iconName()" class="text-primary text-[18px]" />
      </div>
      <div class="mt-2 flex items-baseline gap-2">
        <span class="qa-kpi-value">{{ data.value }}</span>
        @if (data.change) {
          <span class="qa-delta">{{ data.change }}</span>
        }
      </div>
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

  iconName(): string {
    switch (this.data.icon) {
      case 'chat':
        return 'lucideMessageSquare';
      case 'hub':
        return 'lucideShare2';
      case 'speed':
        return 'lucideGauge';
      default:
        return 'lucideBot';
    }
  }
}
