import { Component, inject, input, OnDestroy, OnInit } from '@angular/core';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { FlowBuilderComponent } from './flow-builder.component';

@Component({
  selector: 'app-flow-builder-page',
  host: {
    class: 'block h-full min-h-0',
  },
  template: `<app-flow-builder class="block h-full min-h-0" [flowId]="id()" />`,
  imports: [FlowBuilderComponent],
})
export class FlowBuilderPageComponent implements OnInit, OnDestroy {
  id = input<string | undefined>(undefined);

  private pageSidebarService = inject(PageSidebarService);

  ngOnInit(): void {
    // Hide page sidebar for full-screen builder experience
    this.pageSidebarService.setComponent(null);
  }

  ngOnDestroy(): void {
    this.pageSidebarService.setComponent(null);
  }
}
