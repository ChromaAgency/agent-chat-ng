import { Component, computed, input } from '@angular/core';
import { cn } from '../../../lib/utils';

@Component({
  selector: 'ui-avatar',
  standalone: true,
  template: `
    <div [class]="avatarClass()">
      @if (src(); as image) {
        <img
          [src]="image"
          [alt]="alt()"
          [class]="imageClass()"
        />
      } @else if (fallback(); as fb) {
        <div [class]="fallbackClass()">
          {{ fb }}
        </div>
      } @else {
        <div [class]="fallbackClass()">
          <ng-content />
        </div>
      }
    </div>
  `,
})
export class AvatarComponent {
  src = input<string | null>(null);
  alt = input<string>('Avatar');
  fallback = input<string | null>(null);
  class = input<string>('');

  avatarClass = computed(() =>
    cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full', this.class())
  );

  imageClass = computed(() => 'aspect-square h-full w-full object-cover');

  fallbackClass = computed(() =>
    'flex h-full w-full items-center justify-center rounded-full bg-muted text-sm font-medium'
  );
}
