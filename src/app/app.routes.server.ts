import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'app/**',
    // TODO: Make this work with SSR + hydration
    renderMode: RenderMode.Client,
  },
  {
    path: 'oauth/callback',
    renderMode: RenderMode.Client,
  },
  {
    path: 'app/agents/:id/edit',
    // TODO: Make this work with SSR + hydration
    renderMode: RenderMode.Client,
  },
  {
    path: 'app/channels/:id/edit',
    // TODO: Make this work with SSR + hydration
    renderMode: RenderMode.Client,
  },
  {
    path: 'app/chats/:channelId/:threadId',
    // TODO: Make this work with SSR + hydration
    renderMode: RenderMode.Client,
  },
];
