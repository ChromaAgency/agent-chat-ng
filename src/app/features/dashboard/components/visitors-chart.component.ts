import { Component, OnInit, ViewChild, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgApexchartsModule, ChartComponent, ApexChart, ApexXAxis, ApexDataLabels, ApexStroke, ApexYAxis, ApexGrid, ApexLegend, ApexMarkers } from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  stroke: ApexStroke;
  dataLabels: ApexDataLabels;
  yaxis: ApexYAxis;
  grid: ApexGrid;
  legend: ApexLegend;
  markers: ApexMarkers;
  colors: string[];
  fill: any;
};

/**
 * Visitors Chart Component
 * Displays area chart for mobile and desktop visitors
 */
@Component({
  selector: 'app-visitors-chart',
  standalone: true,
  imports: [CommonModule, NgApexchartsModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="rounded-lg border bg-card p-6 shadow-sm">
      <div class="mb-6 flex items-center justify-between">
        <div>
          <h3 class="text-xl font-semibold">Total Visitors</h3>
          <p class="text-sm text-muted-foreground">Total for the last 3 months</p>
        </div>
        <div class="flex gap-2">
          <button
            *ngFor="let period of periods"
            (click)="selectedPeriod = period"
            [class.bg-primary]="selectedPeriod === period"
            [class.text-primary-foreground]="selectedPeriod === period"
            [class.bg-muted]="selectedPeriod !== period"
            [class.text-muted-foreground]="selectedPeriod !== period"
            class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-primary/90"
          >
            {{ period }}
          </button>
        </div>
      </div>

      <div class="mb-4 flex gap-6">
        <div class="flex items-center gap-2">
          <div class="h-3 w-3 rounded-full bg-slate-900 dark:bg-slate-100"></div>
          <span class="text-sm text-muted-foreground">Mobile</span>
          <span class="text-sm font-semibold">150</span>
        </div>
        <div class="flex items-center gap-2">
          <div class="h-3 w-3 rounded-full bg-slate-400"></div>
          <span class="text-sm text-muted-foreground">Desktop</span>
          <span class="text-sm font-semibold">222</span>
        </div>
      </div>

      <div id="chart">
        <apx-chart
          [series]="chartOptions.series"
          [chart]="chartOptions.chart"
          [xaxis]="chartOptions.xaxis"
          [stroke]="chartOptions.stroke"
          [dataLabels]="chartOptions.dataLabels"
          [yaxis]="chartOptions.yaxis"
          [grid]="chartOptions.grid"
          [legend]="chartOptions.legend"
          [markers]="chartOptions.markers"
          [colors]="chartOptions.colors"
          [fill]="chartOptions.fill"
        ></apx-chart>
      </div>
    </div>
  `,
})
export class VisitorsChartComponent implements OnInit {
  @ViewChild('chart') chart?: ChartComponent;

  public chartOptions!: ChartOptions;
  public selectedPeriod = 'Last 3 months';
  public periods = ['Last 3 months', 'Last 30 days', 'Last 7 days'];

  ngOnInit(): void {
    this.initChart();
  }

  private initChart(): void {
    // Generate mock data for the chart
    const dates = this.generateDates();
    const mobileData = this.generateRandomData(dates.length, 40, 180);
    const desktopData = this.generateRandomData(dates.length, 100, 250);

    this.chartOptions = {
      series: [
        {
          name: 'Mobile',
          data: mobileData,
        },
        {
          name: 'Desktop',
          data: desktopData,
        },
      ],
      chart: {
        type: 'area',
        height: 350,
        zoom: {
          enabled: false,
        },
        toolbar: {
          show: false,
        },
      },
      dataLabels: {
        enabled: false,
      },
      stroke: {
        curve: 'smooth',
        width: 2,
      },
      grid: {
        borderColor: '#e5e7eb',
        strokeDashArray: 4,
      },
      xaxis: {
        categories: dates,
        labels: {
          style: {
            colors: '#9ca3af',
            fontSize: '12px',
          },
        },
        axisBorder: {
          show: false,
        },
        axisTicks: {
          show: false,
        },
      },
      yaxis: {
        labels: {
          style: {
            colors: '#9ca3af',
            fontSize: '12px',
          },
        },
      },
      legend: {
        show: false,
      },
      markers: {
        size: 0,
      },
      colors: ['#0f172a', '#94a3b8'],
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.6,
          opacityTo: 0.2,
          stops: [0, 90, 100],
        },
      },
    };
  }

  private generateDates(): string[] {
    const dates: string[] = [];
    const startDate = new Date('2024-04-01');
    const endDate = new Date('2024-06-30');

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 3)) {
      const month = d.toLocaleString('en-US', { month: 'short' });
      const day = d.getDate();
      dates.push(`${month} ${day}`);
    }

    return dates;
  }

  private generateRandomData(count: number, min: number, max: number): number[] {
    return Array.from({ length: count }, () => Math.floor(Math.random() * (max - min + 1)) + min);
  }
}
