import { Component, computed, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { SidebarService } from '../../core/services/sidebar.service';
import { cn } from '../../../lib/utils';
import { ButtonComponent } from './button.component';
import { SeparatorComponent } from './separator.component';
import { IconPanelLeft } from './icons.component';

const SIDEBAR_WIDTH = '25rem';
const SIDEBAR_WIDTH_DASHBOARD = '10rem';
const SIDEBAR_WIDTH_MOBILE = '12rem';
const SIDEBAR_WIDTH_ICON = '3rem';

/**
 * SidebarProvider - Root wrapper component
 * Equivalent to React's SidebarProvider
 */
@Component({
  selector: 'sidebar-provider',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      [attr.data-slot]="'sidebar-wrapper'"
      [class]="wrapperClass()"
      [style]="wrapperStyle()"
    >
      <ng-content />
    </div>
  `,
})
export class SidebarProviderComponent {
  class = input<string>('');
  private router = inject(Router);
  private sidebarService = inject(SidebarService);

  wrapperClass = computed(() =>
    cn(
      'group/sidebar-wrapper has-data-[variant=inset]:bg-sidebar flex min-h-svh w-full',
      this.class()
    )
  );

  wrapperStyle = computed(() => {
    const isDashboard = this.router.url.includes('/dashboard');
    const width = isDashboard ? SIDEBAR_WIDTH_DASHBOARD : SIDEBAR_WIDTH;
    return {
      '--sidebar-width': width,
      '--sidebar-width-icon': SIDEBAR_WIDTH_ICON,
    };
  });
}

/**
 * Sidebar component - Main sidebar container
 */
@Component({
  selector: 'app-sidebar-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (!sidebarService.isMobile()) {
      <!-- Desktop Sidebar -->
      <div
        class="group peer text-sidebar-foreground hidden md:block"
        [attr.data-state]="sidebarService.state()"
        [attr.data-collapsible]="sidebarService.state() === 'collapsed' ? collapsible() : ''"
        [attr.data-variant]="variant()"
        [attr.data-side]="side()"
        [attr.data-slot]="'sidebar'"
      >
        <!-- Sidebar Gap -->
        <div
          [attr.data-slot]="'sidebar-gap'"
          [class]="gapClass()"
          [style]="gapStyle()"
        ></div>

        <!-- Sidebar Container -->
        <div
          [attr.data-slot]="'sidebar-container'"
          [class]="containerClass()"
          [style]="containerStyle()"
        >
          <div
            [attr.data-sidebar]="'sidebar'"
            [attr.data-slot]="'sidebar-inner'"
            class="bg-sidebar group-data-[variant=floating]:border-sidebar-border flex h-full w-full flex-col group-data-[variant=floating]:rounded-lg group-data-[variant=floating]:border group-data-[variant=floating]:shadow-sm"
          >
            <ng-content />
          </div>
        </div>
      </div>
    } @else {
      <!-- Mobile Sidebar - Sheet implementation would go here -->
      @if (sidebarService.openMobile()) {
        <div class="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm">
          <div
            class="bg-sidebar fixed inset-y-0 left-0 w-(--sidebar-width) border-r p-0 shadow-lg"
            [style]="{ '--sidebar-width': SIDEBAR_WIDTH_MOBILE }"
          >
            <div class="flex h-full w-full flex-col">
              <ng-content />
            </div>
          </div>
        </div>
      }
    }
  `,
})
export class SidebarContainerComponent {
  side = input<'left' | 'right'>('left');
  variant = input<'sidebar' | 'floating' | 'inset'>('sidebar');
  collapsible = input<'offcanvas' | 'icon' | 'none'>('offcanvas');
  class = input<string>('');

  protected sidebarService = inject(SidebarService);
  private router = inject(Router);

  protected SIDEBAR_WIDTH_MOBILE = SIDEBAR_WIDTH_MOBILE;

  gapClass = computed(() =>
    cn(
      'relative w-[var(--sidebar-width)] bg-transparent transition-[width] duration-200 ease-linear',
      'group-data-[collapsible=offcanvas]:w-0',
      'group-data-[side=right]:rotate-180',
      this.variant() === 'floating' || this.variant() === 'inset'
        ? 'group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+1rem)]'
        : 'group-data-[collapsible=icon]:w-[var(--sidebar-width-icon)]'
    )
  );

  gapStyle = computed(() => {
    const isDashboard = this.router.url.includes('/dashboard');
    return {
      '--sidebar-width': isDashboard ? SIDEBAR_WIDTH_DASHBOARD : SIDEBAR_WIDTH,
    };
  });

  containerClass = computed(() =>
    cn(
      'fixed inset-y-0 z-10 hidden h-svh w-[var(--sidebar-width)] transition-[left,right,width] duration-200 ease-linear md:flex',
      this.side() === 'left'
        ? 'left-0 group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)]'
        : 'right-0 group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)]',
      this.variant() === 'floating' || this.variant() === 'inset'
        ? 'p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+1rem+2px)]'
        : 'group-data-[collapsible=icon]:w-[var(--sidebar-width-icon)] group-data-[side=left]:border-r group-data-[side=right]:border-l',
      this.class()
    )
  );

  containerStyle = computed(() => {
    const isDashboard = this.router.url.includes('/dashboard');
    return {
      '--sidebar-width': isDashboard ? SIDEBAR_WIDTH_DASHBOARD : SIDEBAR_WIDTH,
    };
  });
}

/**
 * SidebarTrigger - Button to toggle sidebar
 */
@Component({
  selector: 'sidebar-trigger',
  standalone: true,
  imports: [ButtonComponent, IconPanelLeft],
  template: `
    <ui-button
      [attr.data-sidebar]="'trigger'"
      [attr.data-slot]="'sidebar-trigger'"
      variant="ghost"
      size="icon"
      [class]="cn('size-7', class())"
      (click)="handleClick()"
    >
      <icon-panel-left />
      <span class="sr-only">Toggle Sidebar</span>
    </ui-button>
  `,
})
export class SidebarTriggerComponent {
  class = input<string>('');
  private sidebarService = inject(SidebarService);

  protected cn = cn;

  handleClick() {
    this.sidebarService.toggle();
  }
}

/**
 * SidebarHeader
 */
@Component({
  selector: 'sidebar-header',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-header"',
    '[attr.data-sidebar]': '"header"',
    class: 'flex flex-col gap-2 p-2',
  },
})
export class SidebarHeaderComponent {
  class = input<string>('');
}

/**
 * SidebarContent
 */
@Component({
  selector: 'sidebar-content',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-content"',
    '[attr.data-sidebar]': '"content"',
    class:
      'flex min-h-0 flex-1 flex-col gap-2 overflow-auto group-data-[collapsible=icon]:overflow-hidden',
  },
})
export class SidebarContentComponent {
  class = input<string>('');
}

/**
 * SidebarFooter
 */
@Component({
  selector: 'sidebar-footer',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-footer"',
    '[attr.data-sidebar]': '"footer"',
    class: 'flex flex-col gap-2 p-2',
  },
})
export class SidebarFooterComponent {
  class = input<string>('');
}

/**
 * SidebarSeparator
 */
@Component({
  selector: 'sidebar-separator',
  standalone: true,
  imports: [SeparatorComponent],
  template: `
    <ui-separator
      [attr.data-slot]="'sidebar-separator'"
      [attr.data-sidebar]="'separator'"
      [class]="cn('bg-sidebar-border mx-2 w-auto', class())"
    />
  `,
})
export class SidebarSeparatorComponent {
  class = input<string>('');
  protected cn = cn;
}

/**
 * SidebarGroup
 */
@Component({
  selector: 'sidebar-group',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-group"',
    '[attr.data-sidebar]': '"group"',
    class: 'relative flex w-full min-w-0 flex-col p-2',
  },
})
export class SidebarGroupComponent {
  class = input<string>('');
}

/**
 * SidebarGroupLabel
 */
@Component({
  selector: 'sidebar-group-label',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-group-label"',
    '[attr.data-sidebar]': '"group-label"',
    class:
      'text-sidebar-foreground/70 ring-sidebar-ring flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium outline-hidden transition-[margin,opacity] duration-200 ease-linear focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0 group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0',
  },
})
export class SidebarGroupLabelComponent {
  class = input<string>('');
}

/**
 * SidebarGroupContent
 */
@Component({
  selector: 'sidebar-group-content',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-group-content"',
    '[attr.data-sidebar]': '"group-content"',
    class: 'w-full text-sm',
  },
})
export class SidebarGroupContentComponent {
  class = input<string>('');
}

/**
 * SidebarMenu
 */
@Component({
  selector: 'sidebar-menu',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-menu"',
    '[attr.data-sidebar]': '"menu"',
    class: 'flex min-w-0 flex-col gap-1',
  },
})
export class SidebarMenuComponent {
  class = input<string>('');
}

/**
 * SidebarMenuItem
 */
@Component({
  selector: 'sidebar-menu-item',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-menu-item"',
    '[attr.data-sidebar]': '"menu-item"',
    class: 'group/menu-item relative',
  },
})
export class SidebarMenuItemComponent {
  class = input<string>('');
}

/**
 * SidebarMenuButton
 */
@Component({
  selector: 'sidebar-menu-button',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    @if (href(); as link) {
      <a
        [routerLink]="link"
        routerLinkActive="data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground"
        [attr.data-slot]="'sidebar-menu-button'"
        [attr.data-sidebar]="'menu-button'"
        [attr.data-active]="isActive()"
        [class]="buttonClass()"
      >
        <ng-content />
      </a>
    } @else {
      <button
        [attr.data-slot]="'sidebar-menu-button'"
        [attr.data-sidebar]="'menu-button'"
        [attr.data-active]="isActive()"
        [class]="buttonClass()"
        [disabled]="disabled()"
      >
        <ng-content />
      </button>
    }
  `,
})
export class SidebarMenuButtonComponent {
  href = input<string | null>(null);
  isActive = input<boolean>(false);
  disabled = input<boolean>(false);
  variant = input<'default' | 'outline'>('default');
  size = input<'default' | 'sm' | 'lg'>('default');
  class = input<string>('');

  buttonClass = computed(() => {
    const baseClasses =
      'peer/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-hidden ring-sidebar-ring transition-[width,height,padding] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0';

    const variantClasses = {
      default: '',
      outline:
        'bg-background shadow-[0_0_0_1px_hsl(var(--sidebar-border))] hover:shadow-[0_0_0_1px_hsl(var(--sidebar-accent))]',
    };

    const sizeClasses = {
      default: 'h-8 text-sm',
      sm: 'h-7 text-xs',
      lg: 'h-12 text-sm',
    };

    return cn(
      baseClasses,
      variantClasses[this.variant()],
      sizeClasses[this.size()],
      this.class()
    );
  });
}

/**
 * SidebarInset - Main content area
 */
@Component({
  selector: 'sidebar-inset',
  standalone: true,
  template: `<ng-content />`,
  host: {
    '[attr.data-slot]': '"sidebar-inset"',
    class:
      'bg-background relative flex w-full flex-1 flex-col md:peer-data-[variant=inset]:m-2 md:peer-data-[variant=inset]:ml-0 md:peer-data-[variant=inset]:rounded-xl md:peer-data-[variant=inset]:shadow-sm md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-2',
  },
})
export class SidebarInsetComponent {
  class = input<string>('');
}
