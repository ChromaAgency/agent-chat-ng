import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { WorkspaceService } from '../../core/services/workspace.service';
import { ToolSidebarComponent } from './tool-sidebar.component';

@Component({
  selector: 'tool-layout',
  standalone: true,
  imports: [RouterModule],
  template: `<router-outlet />`,
})
export class ToolLayoutComponent implements OnInit {
  private readonly pageSidebarService = inject(PageSidebarService);
  private readonly workspaceService = inject(WorkspaceService);

  ngOnInit(): void {
    this.workspaceService.initialize();
    this.workspaceService.refreshWorkspaces();
    this.workspaceService.refreshMembers();
    this.pageSidebarService.setComponent(ToolSidebarComponent);
  }

  ngOnDestroy(): void {
    this.pageSidebarService.setComponent(null);
  }
}
