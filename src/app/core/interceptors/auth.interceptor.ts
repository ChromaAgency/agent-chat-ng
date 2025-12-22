import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { lastValueFrom } from 'rxjs';

/**
 * Interceptor funcional para agregar el token de autenticación a las peticiones HTTP
 * Migrado desde la lógica de coreApiFetch en baseService.ts
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const accessToken = authService.getAccessToken();
  console.log('Auth Interceptor - Access Token:', accessToken);
  // Solo agregar el token si existe
  if (!accessToken) {
    return next(req);
  }

  // Clonar la petición y agregar el header de autorización
  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return next(authReq);
};
