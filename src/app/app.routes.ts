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
              {
                path: ':id/voice',
                loadComponent: () =>
                  import('./features/agents/voice/voice-shell.component').then(
                    (m) => m.VoiceShellComponent
                  ),
                children: [
                  {
                    path: '',
                    pathMatch: 'full',
                    redirectTo: 'overlay',
                  },
                  {
                    path: 'overlay',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-overlay-tab.component').then(
                        (m) => m.VoiceOverlayTabComponent
                      ),
                  },
                  {
                    path: 'voz',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-voice-tab.component').then(
                        (m) => m.VoiceVoiceTabComponent
                      ),
                  },
                  {
                    path: 'herramientas',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-tools-tab.component').then(
                        (m) => m.VoiceToolsTabComponent
                      ),
                  },
                  {
                    path: 'flujo',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-flow-tab.component').then(
                        (m) => m.VoiceFlowTabComponent
                      ),
                  },
                  {
                    path: 'analisis',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-analysis-tab.component').then(
                        (m) => m.VoiceAnalysisTabComponent
                      ),
                  },
                  {
                    path: 'avanzado',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-advanced-tab.component').then(
                        (m) => m.VoiceAdvancedTabComponent
                      ),
                  },
                  {
                    path: 'versiones',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-versions-tab.component').then(
                        (m) => m.VoiceVersionsTabComponent
                      ),
                  },
                  {
                    path: 'probar',
                    loadComponent: () =>
                      import('./features/agents/voice/tabs/voice-test-tab.component').then(
                        (m) => m.VoiceTestTabComponent
                      ),
                  },
                ],
              },
            ],
          },
          {
            path: 'voice',
            children: [
              {
                path: '',
                pathMatch: 'full',
                redirectTo: 'conversations',
              },
              {
                path: 'conversations',
                loadComponent: () =>
                  import('./features/voice-conversations/voice-conversations-page.component').then(
                    (m) => m.VoiceConversationsPageComponent
                  ),
              },
              {
                path: 'webhooks',
                loadComponent: () =>
                  import('./features/voice-settings/voice-webhooks-page.component').then(
                    (m) => m.VoiceWebhooksPageComponent
                  ),
              },
              {
                path: 'api-keys',
                loadComponent: () =>
                  import('./features/voice-settings/voice-api-keys-page.component').then(
                    (m) => m.VoiceApiKeysPageComponent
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

