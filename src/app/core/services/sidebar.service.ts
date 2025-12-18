import { Injectable, signal, computed, effect } from '@angular/core';

export type SidebarState = 'expanded' | 'collapsed';

/**
 * Sidebar service - Signal-based state management
 * Replaces React Context API pattern
 */
@Injectable({
  providedIn: 'root',
})
export class SidebarService {
  // State signals
  private _open = signal<boolean>(true);
  private _openMobile = signal<boolean>(false);
  private _isMobile = signal<boolean>(false);

  // Public computed signals
  open = this._open.asReadonly();
  openMobile = this._openMobile.asReadonly();
  isMobile = this._isMobile.asReadonly();

  state = computed<SidebarState>(() => (this._open() ? 'expanded' : 'collapsed'));

  constructor() {
    // Initialize from cookie if available
    if (typeof document !== 'undefined') {
      const savedState = this.getCookie('sidebar_state');
      if (savedState !== null) {
        this._open.set(savedState === 'true');
      }
    }

    // Detect mobile viewport
    if (typeof window !== 'undefined') {
      this.checkMobile();
      window.addEventListener('resize', () => this.checkMobile());
    }

    // Keyboard shortcut: Cmd+B / Ctrl+B
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (e) => {
        if (e.key === 'b' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          this.toggle();
        }
      });
    }

    // Save state to cookie when it changes
    effect(() => {
      const isOpen = this._open();
      this.setCookie('sidebar_state', String(isOpen));
    });
  }

  setOpen(value: boolean) {
    this._open.set(value);
  }

  setOpenMobile(value: boolean) {
    this._openMobile.set(value);
  }

  toggle() {
    if (this._isMobile()) {
      this._openMobile.update((val) => !val);
    } else {
      this._open.update((val) => !val);
    }
  }

  private checkMobile() {
    this._isMobile.set(window.innerWidth < 768); // md breakpoint
  }

  private getCookie(name: string): string | null {
    if (typeof document === 'undefined') return null;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) {
      return parts.pop()?.split(';').shift() ?? null;
    }
    return null;
  }

  private setCookie(name: string, value: string) {
    if (typeof document === 'undefined') return;
    const maxAge = 60 * 60 * 24 * 7; // 7 days
    document.cookie = `${name}=${value}; path=/; max-age=${maxAge}`;
  }
}
