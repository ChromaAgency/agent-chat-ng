import { Component, Injectable, signal, Type } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class PageSidebarService {
    content = signal<Type<any> | null>(null);

    setComponent(component: Type<any> | null): void {
        this.content.set(component);
    }

}