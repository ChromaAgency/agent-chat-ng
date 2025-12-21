import { Component, inject, OnInit } from '@angular/core';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { AgentSidebarComponent } from './agent-sidebar.component';

@Component({
    selector: 'agent-layout',
    template: ``,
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