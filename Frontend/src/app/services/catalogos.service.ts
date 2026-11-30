import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from './api.tokens';

export interface CatalogoOpcion {
  codigo: number;
  descripcion: string;
}

export interface CatalogosResponse {
  
  tiposIdentificacion: CatalogoOpcion[];
  estadosCiviles: CatalogoOpcion[];
}

@Injectable({ providedIn: 'root' })
export class CatalogosService {
  private http = inject(HttpClient);
  private apiUrl = `${inject(API_BASE_URL)}/catalogos`;

  obtenerCatalogos(): Observable<CatalogosResponse> {
    return this.http.get<CatalogosResponse>(this.apiUrl);
  }

  refrescarCatalogos(): Observable<CatalogosResponse> {
    return this.http.post<CatalogosResponse>(`${this.apiUrl}/refrescar`, {});
  }
}