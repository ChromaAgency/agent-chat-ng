import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

/** ponytail: no secondary list rail — Stitch Agentes is single content column */
@Component({
  selector: 'agent-layout',
  template: `<router-outlet />`,
  imports: [RouterModule],
})
export class AgentLayoutComponent {}
