import { Component, inject, OnInit } from '@angular/core';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { AgentSidebarComponent } from './agent-sidebar.component';
import { RouterModule } from "@angular/router";

@Component({
    selector: 'agent-layout',
    template: `<router-outlet />`,
    imports: [RouterModule]
})
export class AgentLayoutComponent implements OnInit {
    private pageSidebarService = inject(PageSidebarService);

        ngOnInit(): void {
            this.pageSidebarService.setComponent(AgentSidebarComponent);
        }

        ngOnDestroy(): void {
            this.pageSidebarService.setComponent(null);
        }
}