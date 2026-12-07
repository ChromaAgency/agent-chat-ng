import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

function hasInvalidTokenMessage(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }

  const errorPayload = (error as { error?: unknown }).error;
  const candidates: string[] = [];

  if (typeof errorPayload === 'string') {
    candidates.push(errorPayload);
  }

  if (errorPayload && typeof errorPayload === 'object') {
    const payload = errorPayload as Record<string, unknown>;

    const directFields = ['detail', 'message', 'error'] as const;
    for (const field of directFields) {
      const value = payload[field];
      if (typeof value === 'string') {
        candidates.push(value);
      }
    }

    const nonFieldErrors = payload['non_field_errors'];
    if (Array.isArray(nonFieldErrors)) {
      for (const entry of nonFieldErrors) {
        if (typeof entry === 'string') {
          candidates.push(entry);
        }
      }
    }
  }

  const normalized = candidates.join(' ').toLowerCase();
  return (
    normalized.includes('token invalido') ||
    normalized.includes('token inválido') ||
    normalized.includes('invalid token') ||
    normalized.includes('token is invalid')
  );
}

/**
 * Interceptor funcional para agregar el token de autenticación a las peticiones HTTP
 * Migrado desde la lógica de coreApiFetch en baseService.ts
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const accessToken = authService.getAccessToken();

  // Solo agregar el token si existe
  if (!accessToken) {
    return next(req);
  }

  const configuredDefault = environment.auth?.defaultScheme || 'Bearer';
  const fallbackAuthPaths = environment.auth?.useTokenForPaths || [];
  const shouldRetryWithAlternativeScheme =
    environment.auth?.retryWithAlternativeScheme ?? true;

  const shouldRetryWithAlternative = fallbackAuthPaths.some((path) => req.url.includes(path));
  const primaryScheme = configuredDefault;
  const fallbackScheme = primaryScheme === 'Token' ? 'Bearer' : 'Token';

  const authReq = req.clone({
    setHeaders: {
      Authorization: `${primaryScheme} ${accessToken}`,
    },
  });

  return next(authReq).pipe(
    catchError((error) => {
      const isAuthFailureByStatus = error.status === 401 || error.status === 403;
      const isAuthFailureByMessage = error.status === 400 && hasInvalidTokenMessage(error);

      if (
        !shouldRetryWithAlternativeScheme ||
        !shouldRetryWithAlternative ||
        (!isAuthFailureByStatus && !isAuthFailureByMessage)
      ) {
        return throwError(() => error);
      }

      const fallbackReq = req.clone({
        setHeaders: {
          Authorization: `${fallbackScheme} ${accessToken}`,
        },
      });

      return next(fallbackReq);
    })
  );
};
