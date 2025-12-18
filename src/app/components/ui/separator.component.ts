import { Component, computed, input } from '@angular/core';
import { cn } from '../../../lib/utils';

@Component({
  selector: 'ui-separator',
  standalone: true,
  template: `<div [class]="computedClass()"></div>`,
})
export class SeparatorComponent {
  orientation = input<'horizontal' | 'vertical'>('horizontal');
  decorative = input<boolean>(true);
  class = input<string>('');

  computedClass = computed(() =>
    cn(
      'shrink-0 bg-border',
      this.orientation() === 'horizontal' ? 'h-[1px] w-full' : 'h-full w-[1px]',
      this.class()
    )
  );
}
