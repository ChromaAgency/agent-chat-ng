import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { WorkspaceService } from '../services/workspace.service';

export const workspaceInterceptor: HttpInterceptorFn = (req, next) => {
  const workspaceService = inject(WorkspaceService);
  const contextHeader = workspaceService.workspaceContextHeader();

  if (!contextHeader) {
    return next(req);
  }

  const normalizedApiUrl = environment.apiUrl.replace(/\/$/, '');
  const isAbsoluteApiRequest = req.url.startsWith(`${normalizedApiUrl}/`);
  const isRelativeApiRequest = req.url.startsWith('/api/');
  const isApiRequest = isAbsoluteApiRequest || isRelativeApiRequest;

  if (!isApiRequest) {
    return next(req);
  }

  // Optional CORS safeguard: for cross-origin APIs, skip custom workspace headers
  // when backend CORS does not yet allow X-Workspace-* headers.
  const allowCrossOriginContextHeader =
    environment.workspace?.allowCrossOriginContextHeader ?? false;
  if (isAbsoluteApiRequest && !allowCrossOriginContextHeader) {
    return next(req);
  }

  const requestPath = isAbsoluteApiRequest ? req.url.slice(normalizedApiUrl.length) : req.url;
  const shouldAttachWorkspaceHeader = workspaceService
    .workspaceHeaderRequiredPaths()
    .some((pathPrefix) => requestPath.startsWith(pathPrefix));

  if (!shouldAttachWorkspaceHeader) {
    return next(req);
  }

  const workspaceReq = req.clone({
    setHeaders: {
      [contextHeader.name]: contextHeader.value,
    },
  });

  return next(workspaceReq);
};
