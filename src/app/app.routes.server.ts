import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'agents/:id/edit',
    renderMode: RenderMode.Client,
  },
  {
    path: 'channels/:id/edit',
    renderMode: RenderMode.Client,
  },
  {
    path: 'chats/:id',
    renderMode: RenderMode.Client,
  },
];
