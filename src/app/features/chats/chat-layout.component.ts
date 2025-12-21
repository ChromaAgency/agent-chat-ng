import { Component, inject, OnInit } from '@angular/core';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { ChatSidebarComponent } from './chat-sidebar.component';
import { RouterModule } from '@angular/router';

@Component({
    selector: 'chat-layout',
     template: `<router-outlet />`,
    imports: [RouterModule]
})
export class ChatLayoutComponent implements OnInit {
    private pageSidebarService = inject(PageSidebarService);

        ngOnInit(): void {
            this.pageSidebarService.setComponent(ChatSidebarComponent);
        }

        ngOnDestroy(): void {
            this.pageSidebarService.setComponent(null);
        }
}