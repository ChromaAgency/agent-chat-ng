import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

/** ponytail: no secondary list rail — Stitch Flujos is single content column */
@Component({
  selector: 'flow-layout',
  host: {
    class: 'block h-full min-h-0',
  },
  template: `<router-outlet />`,
  imports: [RouterModule],
})
export class FlowLayoutComponent {}
