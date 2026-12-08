import { Component, OnInit, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { WorkspaceService } from '../../core/services/workspace.service';

/** ponytail: no secondary list rail — Stitch Tools is single content column */
@Component({
  selector: 'tool-layout',
  standalone: true,
  imports: [RouterModule],
  template: `<router-outlet />`,
})
export class ToolLayoutComponent implements OnInit {
  private readonly workspaceService = inject(WorkspaceService);

  ngOnInit(): void {
    this.workspaceService.initialize();
    this.workspaceService.refreshWorkspaces();
    this.workspaceService.refreshMembers();
  }
}
