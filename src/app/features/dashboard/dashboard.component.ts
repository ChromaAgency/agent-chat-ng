import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Dashboard Component - Placeholder
 * TODO: Implement dashboard with metrics and charts
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="flex h-full flex-col items-center justify-center gap-4">
      <h1 class="text-4xl font-bold">Dashboard</h1>
      <p class="text-muted-foreground">Dashboard functionality coming soon...</p>
    </div>
  `,
})
export class DashboardComponent {}
