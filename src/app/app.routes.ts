import { Routes } from '@angular/router';
import { isLoggedInGuard } from './login-guard';

/**
 * Configuración de rutas de la aplicación
 * Migrado desde Next.js file-based routing a Angular routing moderno
 */
export const routes: Routes = [
  {
    path: '', 
    children: [
      // Landing page
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/landing/landing.component').then((m) => m.LandingComponent),
      },
      // OAuth callback
      {
        path: 'oauth/callback',
        loadComponent: () =>
          import('./features/landing/oauth-callback.component').then((m) => m.OAuthCallbackComponent),
      },
      {
        path: 'whatsapp/embedded-signup/callback',
        loadComponent: () =>
          import('./features/channels/whatsapp-embedded-signup-callback.component').then(
            (m) => m.WhatsAppEmbeddedSignupCallbackComponent
          ),
      },
      {
        path: 'app',
        canActivateChild: [isLoggedInGuard],
        loadComponent: () =>
          import('./main-layout.component').then((m) => m.MainLayoutComponent),
        children: [
          {
            path: '',
            redirectTo: 'dashboard',
            pathMatch: 'full',
          },
          // Dashboard
          {
            path: 'dashboard',
            loadComponent: () =>
              import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
          },
          // Workspaces
          {
            path: 'workspaces',
            loadComponent: () =>
              import('./features/workspaces/workspaces.component').then((m) => m.WorkspacesComponent),
          },
          // Agents
          {
            path: 'agents',
            loadComponent: () =>
              import('./features/agents/agent-layout.component').then((m) => m.AgentLayoutComponent),

            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/agents/agent-list.component').then(
                    (m) => m.AgentListComponent
                  ),
              },
              {
                path: 'new',
                loadComponent: () =>
                  import('./features/agents/agent-page.component').then(
                    (m) => m.AgentPageComponent
                  ),
              },
              {
                path: ':id/edit',
                loadComponent: () =>
                  import('./features/agents/agent-page.component').then(
                    (m) => m.AgentPageComponent
                  ),
              },
            ],
          },
          // Tools
          {
            path: 'tools',
            loadComponent: () =>
              import('./features/tools/tool-layout.component').then((m) => m.ToolLayoutComponent),
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/tools/tool-list.component').then((m) => m.ToolListComponent),
              },
              {
                path: 'new',
                loadComponent: () =>
                  import('./features/tools/tool-page.component').then((m) => m.ToolPageComponent),
              },
              {
                path: ':id/edit',
                loadComponent: () =>
                  import('./features/tools/tool-page.component').then((m) => m.ToolPageComponent),
              },
            ],
          },
          // Channels
          {
            path: 'channels',
            loadComponent: () =>
              import('./features/channels/channel-layout.component').then((m) => m.ChannelLayoutComponent),
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/channels/channel-list.component').then(
                    (m) => m.ChannelListComponent
                  ),
              },
              {
                path: 'new',
                loadComponent: () =>
                  import('./features/channels/channel-page.component').then(
                    (m) => m.ChannelPageComponent
                  ),
              },
              {
                path: ':id/edit',
                loadComponent: () =>
                  import('./features/channels/channel-page.component').then(
                    (m) => m.ChannelPageComponent
                  ),
              },
            ],
          },
          // Flows
          {
            path: 'flows',
            loadComponent: () =>
              import('./features/flows/flow-layout.component').then((m) => m.FlowLayoutComponent),
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/flows/flow-list.component').then((m) => m.FlowListComponent),
              },
              {
                path: 'new',
                loadComponent: () =>
                  import('./features/flows/flow-builder-page.component').then(
                    (m) => m.FlowBuilderPageComponent
                  ),
              },
              {
                path: ':id/edit',
                loadComponent: () =>
                  import('./features/flows/flow-builder-page.component').then(
                    (m) => m.FlowBuilderPageComponent
                  ),
              },
              {
                path: ':id/sessions',
                loadComponent: () =>
                  import('./features/flows/flow-sessions.component').then(
                    (m) => m.FlowSessionsComponent
                  ),
              },
            ],
          },
          // Chats
          {
            path: 'chats',
             loadComponent: () =>
              import('./features/chats/chat-layout.component').then((m) => m.ChatLayoutComponent),
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/chats/chat-list.component').then(
                    (m) => m.ChatListComponent
                  ),
              },
              {
                path: ':channelId/:threadId',
                loadComponent: () =>
                  import('./features/chats/chat-page.component').then(
                    (m) => m.ChatPageComponent
                  ),
              },
            ],
          },
        ],
      },
    ]
  }
];

