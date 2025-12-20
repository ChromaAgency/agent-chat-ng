import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'app/agents/:id/edit',
    renderMode: RenderMode.Client,
  },
  {
    path: 'app/channels/:id/edit',
    renderMode: RenderMode.Client,
  },
  {
    path: 'app/chats/:id',
    renderMode: RenderMode.Client,
  },
];
