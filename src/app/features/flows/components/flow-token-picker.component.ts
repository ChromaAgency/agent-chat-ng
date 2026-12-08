import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBraces, lucideChevronDown } from '@ng-icons/lucide';

export type FlowTokenOption = { label: string; token: string; hint?: string };

@Component({
  selector: 'app-flow-token-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgIcon],
  providers: [provideIcons({ lucideBraces, lucideChevronDown })],
  template: `
    <div class="qa-combobox">
      <div class="relative">
        <ng-icon
          name="lucideBraces"
          size="14"
          class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
        />
        <input
          type="text"
          class="qa-input h-8 pr-8 pl-8 text-xs"
          autocomplete="off"
          [placeholder]="placeholder()"
          [ngModel]="search()"
          (ngModelChange)="onSearch($event)"
          (focus)="open.set(true)"
          (blur)="onBlur()"
          (keydown.escape)="open.set(false)"
          (keydown.enter)="pickFirst($event)"
        />
        <ng-icon
          name="lucideChevronDown"
          size="14"
          class="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"
        />
      </div>

      @if (open()) {
        <div class="qa-combobox-options">
          @if (filtered().length === 0) {
            <div class="qa-combobox-empty">Sin coincidencias.</div>
          } @else {
            @for (opt of filtered(); track opt.token) {
              <button
                type="button"
                class="qa-combobox-option flex flex-col items-start gap-0.5"
                (mousedown)="pick(opt, $event)"
              >
                <span class="font-mono text-xs font-semibold text-[var(--qa-navy-ink)]">{{ opt.label }}</span>
                <span class="text-muted-foreground font-mono text-[11px]">{{ opt.hint || opt.token }}</span>
              </button>
            }
          }
        </div>
      }
    </div>
  `,
})
export class FlowTokenPickerComponent {
  readonly options = input.required<FlowTokenOption[]>();
  readonly placeholder = input('Buscar variable…');
  readonly picked = output<string>();

  readonly search = signal('');
  readonly open = signal(false);

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const opts = this.options();
    if (!q) return opts;
    return opts.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.token.toLowerCase().includes(q) ||
        (opt.hint || '').toLowerCase().includes(q),
    );
  });

  onSearch(value: string): void {
    this.search.set(value);
    this.open.set(true);
  }

  onBlur(): void {
    // mousedown on option fires before blur close
    setTimeout(() => this.open.set(false), 120);
  }

  pick(opt: FlowTokenOption, event: Event): void {
    event.preventDefault();
    this.picked.emit(opt.token);
    this.search.set('');
    this.open.set(false);
  }

  pickFirst(event: Event): void {
    const first = this.filtered()[0];
    if (!first) return;
    event.preventDefault();
    this.picked.emit(first.token);
    this.search.set('');
    this.open.set(false);
  }
}
