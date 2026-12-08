import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

/** ponytail: no secondary list rail — Stitch Canales is single content column */
@Component({
  selector: 'channel-layout',
  standalone: true,
  template: `<router-outlet />`,
  imports: [RouterModule],
})
export class ChannelLayoutComponent {}
