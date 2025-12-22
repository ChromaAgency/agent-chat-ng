import {  inject, Injectable, PLATFORM_ID, REQUEST, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { from, Observable, shareReplay } from 'rxjs';
import { CookieService } from 'ngx-cookie-service';
import { isPlatformServer } from '@angular/common';
import { Router } from '@angular/router';

/**
 * Servicio de autenticación usando Signals
 * Migrado desde authStore.ts de Zustand
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  // Signals para el estado de autenticación
  private accessToken = signal<string | null>(null);
  private accessTokenExpires = signal<Date | null>(null);
  private cookieService = inject(CookieService);
  private router = inject(Router);
  http = inject(HttpClient);
  constructor() {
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
        
        this.cookieService.set('accessToken', access_token, expires_in / 60 / 60 / 24, '/', '', true, 'Strict');
        this.cookieService.set('refreshToken', refresh_token, 30, '/', '', true, 'Strict'); // 30 days
        this.cookieService.set('accessTokenExpires', expiresAt.toISOString(), expires_in / 60 / 60 / 24, '/', '', true, 'Strict');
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
    // Leer del signal o directamente desde cookies sin modificar estado
    const token = this.accessToken();
    
    // Si no hay token en el signal, leer desde cookies sin modificar
    if (!token) {
      return this.cookieService.get('accessToken') || null;
    }
    
    const expires = this.accessTokenExpires();
    const currentTime = new Date();
    
    // Si el token está expirado o está por expirar, refrescarlo
    if (expires && currentTime >= expires) {
      // this.getRefreshToken(); --- IGNORE --- we should implement this in the future to avoid re-login
      return this.accessToken();
    }

    return this.accessToken();
  }

  /**
   * Inicializa el estado desde las cookies del navegador
   * Este método modifica el estado y NO debe ser llamado desde computed o effects
   */
  initializeFromCookies(): void {
    if (this.cookieService.get('accessToken') && this.cookieService.get('accessTokenExpires')) {
      const expiresDate = this.convertIsoStringToDate(this.cookieService.get('accessTokenExpires'));
      this.setAccessToken(this.cookieService.get('accessToken'), expiresDate);
    }
  }
  private getRefreshTokenFromCookie(): string | null {
 
    return this.cookieService.get('refreshToken') || null;
  }
  /**
   * Refresca el token de acceso
   */
  private getRefreshToken(): Observable<any> {
    console.log('Refreshing access token...');
    const refreshToken = this.getRefreshTokenFromCookie();
    console.log('Refreshing access token...', refreshToken);
    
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
      },
      complete: () => {
        this.router.navigate(['/app/dashboard']);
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
