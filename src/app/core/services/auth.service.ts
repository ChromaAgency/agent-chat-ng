import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { from, Observable, shareReplay } from 'rxjs';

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
    const response =  this.http
      .post(`${environment.apiUrl}/o/token/`, new URLSearchParams({
        code,
        grant_type: 'authorization_code',
        client_id: encodeURIComponent(clientID),
        client_secret: encodeURIComponent(clientSecret),
        redirect_uri: redirectUri,
        code_verifier: 'challenge'
      }), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }).pipe(
      shareReplay(1) // Shares the source and replays the last 1 value to new subscribers
    )
    response.subscribe({
      next: (data: any) => {
        const { access_token, refresh_token, expires_in } = data;
        const expiresAt = this.convertTimestampToDate(Date.now() + expires_in * 1000);
        console.log('Token exchange successful:', data);
        this.accessToken.set(access_token);
        this.accessTokenExpires.set(expiresAt);
        
        // Store tokens in cookies
        document.cookie = `accessToken=${access_token}; path=/; SameSite=Strict`;
        document.cookie = `refreshToken=${refresh_token}; path=/; SameSite=Strict`;
        document.cookie = `accessTokenExpires=${expiresAt.toISOString()}; path=/; SameSite=Strict`;
      },
      error: (err) => {
        console.error('Error exchanging code for token:', err);
        this.clearAccessToken();
      }
    });
    return response;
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
      this.refreshToken();
      return this.accessToken();
    }

    return this.accessToken();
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
  private getRefreshTokenFromCookie(): string | null {
    if (typeof document === 'undefined') return null;

    const cookies = document.cookie.split(';').reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split('=');
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );
    return cookies['refreshToken'] || null;
  }
  /**
   * Refresca el token de acceso
   */
  private refreshToken(): Observable<any> {
    const refreshToken = this.getRefreshTokenFromCookie();
    
    if (!refreshToken) {
      console.error('No refresh token available');
      this.clearAccessToken();
      return from([null]);
    }

    const clientID = environment.clientId;
    const clientSecret = environment.secretId;

    const response = this.http.post(`${environment.apiUrl}/o/token/`, new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: encodeURIComponent(clientID),
      client_secret: encodeURIComponent(clientSecret),
    }), {
      headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
      }
    })
    response.subscribe({
      next: (data: any) => {
      const { access_token, expires_in } = data;
      const newExpires = this.convertTimestampToDate(Date.now() + expires_in * 1000);

      this.accessToken.set(access_token);
      this.accessTokenExpires.set(newExpires);
      },
      error: (err) => {
      console.error('Error refreshing token:', err);
      this.clearAccessToken();
      }
    });
    return response;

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
