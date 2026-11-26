import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from './api.tokens';

export interface LoginResponse {
  token: string;
  rol: 'ANALISTA' | 'APROBADOR';
  usuario: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
private apiUrl = `${inject(API_BASE_URL)}/auth`;

  rolActivo = signal<string | null>(sessionStorage.getItem('rol'));
  etiquetaUsuario = signal<string>(sessionStorage.getItem('usuario') || '');

  login(usuario: string, password: string): Observable<LoginResponse> {
    
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { usuario, password }).pipe(
      tap((res) => {
        sessionStorage.setItem('portal_token', res.token);
        sessionStorage.setItem('rol', res.rol);
        sessionStorage.setItem('usuario', res.usuario);
        this.rolActivo.set(res.rol);
        this.etiquetaUsuario.set(res.usuario);
      })
    );
  }

  cerrarSesion(): void {
    sessionStorage.removeItem('portal_token');
    sessionStorage.removeItem('rol');
    sessionStorage.removeItem('usuario');
    this.rolActivo.set(null);
    this.etiquetaUsuario.set('');
  }
}