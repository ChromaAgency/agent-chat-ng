/**
 * Archivo de configuración de entornos
 */
export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000', // Ajusta esto según tu configuración
  redirectUri: 'http://localhost:4200/oauth/callback',
  clientId: 'LKdGH37NDbxXNrMuu7GbDfpejgTqIAmEpBxhc1dC', // Reemplaza con tu client ID real
  secretId: 'Zq2Ow7okrxWBcogqbL8Gxxp8IlhSwYjUXta4xwbZWYaF2BtB4FCL4tV8btbDWxHCBATHBXsl7vWOdhrTZLgZfbp6joftx1tQiigohD5JP681KtU5FNy0mRm23n7rJcdb', // Reemplaza con tu client secret real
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
