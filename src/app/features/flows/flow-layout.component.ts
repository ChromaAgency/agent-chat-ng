import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { FlowSidebarComponent } from './flow-sidebar.component';

@Component({
  selector: 'flow-layout',
  host: {
    class: 'block h-full min-h-0',
  },
  template: `<router-outlet />`,
  imports: [RouterModule],
})
export class FlowLayoutComponent implements OnInit, OnDestroy {
  private pageSidebarService = inject(PageSidebarService);

  ngOnInit(): void {
    this.pageSidebarService.setComponent(FlowSidebarComponent);
  }

  ngOnDestroy(): void {
    this.pageSidebarService.setComponent(null);
  }
}
