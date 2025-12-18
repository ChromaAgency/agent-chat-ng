import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { cn } from '../../../lib/utils';

/**
 * Simplified dropdown menu component
 * In a production app, consider using Angular CDK Overlay or a UI library
 */
@Component({
  selector: 'ui-dropdown-menu',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative inline-block" (clickOutside)="close()">
      <div (click)="toggle()">
        <ng-content select="[trigger]" />
      </div>

      @if (isOpen()) {
        <div
          [class]="menuClass()"
          [@fadeIn]
        >
          <ng-content select="[content]" />
        </div>
      }
    </div>
  `,
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class DropdownMenuComponent {
  class = input<string>('');
  isOpen = signal(false);

  menuClass = input.required<string>();

  toggle() {
    this.isOpen.update(open => !open);
  }

  close() {
    this.isOpen.set(false);
  }

  onDocumentClick(event: MouseEvent) {
    // This will be handled by click outside directive in production
  }
}

@Component({
  selector: 'ui-dropdown-menu-trigger',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-state]': 'open() ? "open" : "closed"',
  },
})
export class DropdownMenuTriggerComponent {
  open = input<boolean>(false);
}

@Component({
  selector: 'ui-dropdown-menu-content',
  standalone: true,
  imports: [CommonModule],
  template: `<ng-content />`,
})
export class DropdownMenuContentComponent {
  class = input<string>('');
  align = input<'start' | 'center' | 'end'>('start');
  side = input<'top' | 'right' | 'bottom' | 'left'>('bottom');
  sideOffset = input<number>(4);

  computedClass = signal(
    cn(
      'z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md',
      'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
      this.class()
    )
  );
}

@Component({
  selector: 'ui-dropdown-menu-item',
  standalone: true,
  template: `<ng-content />`,
})
export class DropdownMenuItemComponent {
  class = input<string>('');
  disabled = input<boolean>(false);
  clicked = output<void>();

  computedClass = signal(
    cn(
      'relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
      this.class()
    )
  );

  handleClick() {
    if (!this.disabled()) {
      this.clicked.emit();
    }
  }
}

@Component({
  selector: 'ui-dropdown-menu-separator',
  standalone: true,
  template: `<div class="bg-muted -mx-1 my-1 h-px"></div>`,
})
export class DropdownMenuSeparatorComponent {}

@Component({
  selector: 'ui-dropdown-menu-label',
  standalone: true,
  template: `<ng-content />`,
})
export class DropdownMenuLabelComponent {
  class = input<string>('');

  computedClass = signal(cn('px-2 py-1.5 text-sm font-semibold', this.class()));
}
