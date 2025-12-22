import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { lastValueFrom } from 'rxjs';

export const isLoggedInGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
 
  
  const token = authService.getAccessToken();
  console.log('Login Guard - Access Token:', token);
  
  if (!token) {
    // Redirect to landing page if not authenticated
    router.navigate(['/']);
    return false;
  }

  return true;
};
