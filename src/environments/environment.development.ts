/**
 * Archivo de configuración de entornos
 */
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000', // Ajusta esto según tu configuración
  redirectUri: 'http://localhost:4200/oauth/callback',
  clientId: 'biPbt6uHP3pjKAwkCjbZLG6xHPPMwdUcR5rY5Uy7', // Reemplaza con tu client ID real
  secretId: 'NzbH8s9hd9v4hjma16pgk4CyCbXJPWDMu3V8AFzMJFuf1WbkUIYQ9WVKgDiSNnJc8cnL6AS6PkW955XA6HMU6C80bTYOeenubRuV5w6jOD4o9A4AL2z2HGKe0TOmHUi8', // Reemplaza con tu client secret real
  auth: {
    defaultScheme: 'Bearer',
    useTokenForPaths: ['/api/agents', '/api/tools', '/api/flows'],
    retryWithAlternativeScheme: true,
  },
  workspace: {
    basePath: '/api/workspaces',
    contextHeader: 'id',
    headerRequiredPaths: ['/api/chat/', '/api/agents/', '/api/flows/', '/api/tools/'],
    allowCrossOriginContextHeader: true,
    activeWorkspaceCookieName: 'active_workspace_id',
  },
};
