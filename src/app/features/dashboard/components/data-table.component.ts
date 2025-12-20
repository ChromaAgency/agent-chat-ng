import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  createAngularTable,
  FlexRenderDirective,
  getCoreRowModel,
  getSortedRowModel,
  SortingState,
  ColumnDef,
} from '@tanstack/angular-table';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUpDown, lucideChevronUp, lucideChevronDown } from '@ng-icons/lucide';

export interface VisitorData {
  date: string;
  mobile: number;
  desktop: number;
  total: number;
  change: string;
}

/**
 * Data Table Component using TanStack Table
 * Displays detailed visitor statistics
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, FlexRenderDirective, NgIcon],
  providers: [provideIcons({ lucideArrowUpDown, lucideChevronUp, lucideChevronDown })],
  template: `
    <div class="rounded-lg border bg-card shadow-sm">
      <div class="p-6">
        <h3 class="text-xl font-semibold">Detailed Statistics</h3>
        <p class="text-sm text-muted-foreground">Daily visitor breakdown</p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead class="border-y bg-muted/50">
            <tr>
              @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
                @for (header of headerGroup.headers; track header.id) {
                  <th
                    class="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                  >
                    @if (!header.isPlaceholder) {
                      <div
                        [class.cursor-pointer]="header.column.getCanSort()"
                        [class.select-none]="header.column.getCanSort()"
                        (click)="header.column.getToggleSortingHandler()?.($event)"
                        class="flex items-center gap-2"
                      >
                        <ng-container
                          *flexRender="
                            header.column.columnDef.header;
                            props: header.getContext();
                            let headerContent
                          "
                        >
                          {{ headerContent }}
                        </ng-container>
                        @if (header.column.getCanSort()) {
                          <ng-icon
                            [name]="
                              header.column.getIsSorted() === 'asc'
                                ? 'lucideChevronUp'
                                : header.column.getIsSorted() === 'desc'
                                  ? 'lucideChevronDown'
                                  : 'lucideArrowUpDown'
                            "
                            size="14"
                            class="text-muted-foreground"
                          />
                        }
                      </div>
                    }
                  </th>
                }
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            @for (row of table.getRowModel().rows; track row.id) {
              <tr class="transition-colors hover:bg-muted/50">
                @for (cell of row.getVisibleCells(); track cell.id) {
                  <td class="whitespace-nowrap px-6 py-4 text-sm">
                    <ng-container
                      *flexRender="cell.column.columnDef.cell; props: cell.getContext(); let cellContent"
                    >
                      {{ cellContent }}
                    </ng-container>
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="border-t px-6 py-4">
        <p class="text-sm text-muted-foreground">
          Showing <span class="font-medium">{{ table.getRowModel().rows.length }}</span> entries
        </p>
      </div>
    </div>
  `,
})
export class DataTableComponent implements OnInit {
  sorting = signal<SortingState>([]);

  readonly columns: ColumnDef<VisitorData>[] = [
    {
      accessorKey: 'date',
      header: 'Date',
      cell: (info) => info.getValue(),
    },
    {
      accessorKey: 'mobile',
      header: 'Mobile',
      cell: (info) => info.getValue<number>().toLocaleString(),
    },
    {
      accessorKey: 'desktop',
      header: 'Desktop',
      cell: (info) => info.getValue<number>().toLocaleString(),
    },
    {
      accessorKey: 'total',
      header: 'Total',
      cell: (info) => info.getValue<number>().toLocaleString(),
    },
    {
      accessorKey: 'change',
      header: 'Change',
      cell: (info) => {
        const value = info.getValue<string>();
        const isPositive = value.startsWith('+');
        return value;
      },
    },
  ];

  data = signal<VisitorData[]>(this.generateMockData());

  table = createAngularTable(() => ({
    data: this.data(),
    columns: this.columns,
    state: {
      sorting: this.sorting(),
    },
    onSortingChange: (updaterOrValue) => {
      typeof updaterOrValue === 'function'
        ? this.sorting.update(updaterOrValue)
        : this.sorting.set(updaterOrValue);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  }));

  ngOnInit(): void {
    // Data is already initialized
  }

  private generateMockData(): VisitorData[] {
    const data: VisitorData[] = [];
    const startDate = new Date('2024-06-01');

    for (let i = 0; i < 15; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);

      const mobile = Math.floor(Math.random() * 100) + 80;
      const desktop = Math.floor(Math.random() * 150) + 150;
      const total = mobile + desktop;
      const changeValue = (Math.random() * 30 - 10).toFixed(1);
      const change = changeValue.startsWith('-') ? changeValue : `+${changeValue}`;

      data.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        mobile,
        desktop,
        total,
        change: `${change}%`,
      });
    }

    return data;
  }
}
