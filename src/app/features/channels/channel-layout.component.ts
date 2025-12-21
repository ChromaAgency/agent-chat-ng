import { Component, inject, OnInit } from '@angular/core';
import { PageSidebarService } from '../../core/services/page-sidebar.service';
import { ChannelSidebarComponent } from './channel-sidebar.component';

@Component({
    selector: 'chat-layout',
    template: ``,
})
export class ChannelLayoutComponent implements OnInit {
    private pageSidebarService = inject(PageSidebarService);

        ngOnInit(): void {
            this.pageSidebarService.setComponent(ChannelSidebarComponent);
        }

        ngOnDestroy(): void {
            this.pageSidebarService.setComponent(null);
        }
}