import { Injectable, signal, computed } from '@angular/core';

export interface Breadcrumb {
    label: string;
    url?: string;
}

@Injectable({
    providedIn: 'root'
})
export class BreadcrumbsService {
    private breadcrumbsSignal = signal<Breadcrumb[]>([]);
    public breadcrumbs = this.breadcrumbsSignal.asReadonly();

    setBreadcrumbs(breadcrumbs: Breadcrumb[]): void {
        this.breadcrumbsSignal.set(breadcrumbs);
    }

    addBreadcrumb(breadcrumb: Breadcrumb): void {
        this.breadcrumbsSignal.update(current => [...current, breadcrumb]);
        console.log('Breadcrumb added:', breadcrumb);
    console.log('Breadcrumb added:', this.breadcrumbsSignal());
    }

    clear(): void {
        this.breadcrumbsSignal.set([]);
    }


}
