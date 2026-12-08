/**
 * Archivo de configuración de entornos
 */
export const environment = {
  production: false,
  apiUrl: 'https://quantum-agents-api.quantumcorp.com.mx', // Ajusta esto según tu configuración
  redirectUri: 'https://agent-chat-ng.vercel.app/oauth/callback',
  clientId: 'h6NdZPcNBYx1S1rt2utGymQM5vxw1VDda0I0CjhB', // Reemplaza con tu client ID real
  secretId: 'DCFV3q7240MelbwAtMDsegJXncyHQljHck3HC1XHDLPvaDIYxOCEevk0Fl9hKUTwu4t909Wvo9f9CRrDbsqIINzm5gdLnZ0peburAhgbFvT0jVNVbVlR6GHDT0YoUOrf', // Reemplaza con tu client secret real
  auth: {
    defaultScheme: 'Bearer',
    useTokenForPaths: ['/api/agents', '/api/tools', '/api/flows', '/api/voice'],
    retryWithAlternativeScheme: true,
  },
  workspace: {
    basePath: '/api/workspaces',
    contextHeader: 'id',
    headerRequiredPaths: ['/api/chat/', '/api/agents/', '/api/tools/', '/api/flows/', '/api/voice'],
    allowCrossOriginContextHeader: true,
    activeWorkspaceCookieName: 'active_workspace_id',
  },
};
