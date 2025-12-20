import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable } from 'rxjs';

/**
 * Servicio de autenticación usando Signals
 * Migrado desde authStore.ts de Zustand
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  // Signals para el estado de autenticación
  private readonly accessToken = signal<string | null>(null);
  private readonly accessTokenExpires = signal<Date | null>(null);

  constructor(private http: HttpClient) {
    this.initializeFromCookies();
  }

  exchangeCodeForToken(code: string): Observable<any> {
    const clientID = environment.clientId;
    const clientSecret = environment.secretId;
    const redirectUri = environment.redirectUri;
    return this.http
      .post(`${environment.apiUrl}/o/token/`, new URLSearchParams({ 
            code, 
            grant_type: 'authorization_code',
            client_id: encodeURIComponent(clientID),
            client_secret: encodeURIComponent(clientSecret),
            redirect_uri: redirectUri,
            code_verifier: 'challenge'
       }), {
        headers:{
                     'Content-Type': 'application/x-www-form-urlencoded'
        }
       })
  }
      
  setAccessToken(token: string, expires: Date): void {
    this.accessToken.set(token);
    this.accessTokenExpires.set(expires);
  }

  clearAccessToken(): void {
    this.accessToken.set(null);
    this.accessTokenExpires.set(null);
  }
  /**
   * Obtiene el token de acceso actual, refrescándolo si es necesario
   */
  getAccessToken(): string | null {
    const token = this.accessToken();
    const expires = this.accessTokenExpires();
    const currentTime = new Date();

    // Si no hay token, intentar inicializar desde cookies
    if (!token) {
      this.initializeFromCookies();
      return this.accessToken();
    }

    // Si el token está expirado o está por expirar, refrescarlo
    if (expires && currentTime >= expires) {
      // En un caso real, deberías hacer esto de forma asíncrona
      // Por ahora, devolvemos null si está expirado
      this.refreshToken();
      return null;
    }

    return token;
  }

  /**
   * Inicializa el estado desde las cookies del navegador
   */
  private initializeFromCookies(): void {
    if (typeof document === 'undefined') return;

    const cookies = document.cookie.split(';').reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split('=');
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );

    if (cookies['accessToken']) {
      this.accessToken.set(cookies['accessToken']);
    }

    if (cookies['accessTokenExpires']) {
      const expiresDate = this.convertIsoStringToDate(cookies['accessTokenExpires']);
      this.accessTokenExpires.set(expiresDate);
    }
  }

  /**
   * Refresca el token de acceso
   */
  private async refreshToken(): Promise<void> {
    try {
      const response = await fetch('/api/oauth/refresh_token', {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to refresh token');
      }

      const { accessToken: newAccessToken, expiresIn } = await response.json();
      const newExpires = this.convertTimestampToDate(Date.now() + expiresIn * 1000);

      this.accessToken.set(newAccessToken);
      this.accessTokenExpires.set(newExpires);
    } catch (error) {
      console.error('Error refreshing token:', error);
      this.accessToken.set(null);
      this.accessTokenExpires.set(null);
    }
  }

  /**
   * Convierte un timestamp a Date
   */
  private convertTimestampToDate(timestamp: number): Date {
    return new Date(timestamp);
  }

  /**
   * Convierte una cadena ISO a Date
   */
  private convertIsoStringToDate(isoString: string): Date {
    return new Date(isoString);
  }

  /**
   * Obtiene información del usuario actual
   */
  async getCurrentUser() {
    // Esta lógica se implementará con httpResource en un servicio separado
    return null;
  }
}
