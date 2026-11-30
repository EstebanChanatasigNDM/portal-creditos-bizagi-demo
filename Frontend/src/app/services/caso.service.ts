import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE_URL } from './api.tokens';

export interface CrearCasoResponse {
  exito: boolean;
  numeroCaso: string;
}

export interface ArchivoOData {
  fileName: string;
  data: string;
}

export interface ArchivoRespuesta {
  fileName: string;
  url: string;
}

export interface Workitem {
  id: number;
  taskName?: string;
  displayName?: string;
  state?: string;
}

export interface AvanzarCasoRequest {
  
  tipoIdentificacion: number | null;
  estadoCivil: number | null;
  identificacion: string;
  nombres: string;
  apellidos: string;
  email: string;
  ingresos: number;
  egresos: number;
  total: number;
  monto: number;
  plazo: number;
  interes: number;
  cuota: number;
  casoAprobadoAnalista: boolean;
  archivoRespaldo?: ArchivoOData | null;
}

export interface CasoDetalleResponse {
  numeroCaso: string;
  fechaCreacion: string | null;
  tipoIdentificacion: number | null;
  estadoCivil: number | null;
  identificacion: string;
  nombres: string;
  apellidos: string;
  email: string;
  ingresos: number;
  egresos: number;
  total: number;
  monto: number;
  plazo: number;
  interes: number;
  cuota: number;
  respaldo: ArchivoRespuesta | null;
  observacionAprobador: string | null;
  resultadoAprobadorCodigo: number | null;
  tipoIdentificacionDescripcion: string | null;
}

export interface AprobarCasoRequest {
  casoAprobado: boolean;
  observacionAprobador?: string;
}

@Injectable({ providedIn: 'root' })
export class CasoService {
  private http = inject(HttpClient);
  private apiUrl = `${inject(API_BASE_URL)}/casos`;
  private readonly STORAGE_KEY = 'bizagi_workitem_id';

  workitemIdActual = signal<number | null>(this.leerWorkitemGuardado());

  crearCaso(): Observable<CrearCasoResponse> {
    return this.http.post<CrearCasoResponse>(this.apiUrl, {});
  }

  obtenerWorkitems(idCase: string | number): Observable<Workitem[]> {
    return this.http.get<Workitem[]>(`${this.apiUrl}/${idCase}/workitems`).pipe(
      tap((workitems) => {
        if (workitems.length > 0) {
          this.guardarWorkitemId(workitems[0].id);
        } else {
          this.limpiarWorkitemId();
        }
      }),
    );
  }

  guardarWorkitemId(id: number): void {
    this.workitemIdActual.set(id);
    sessionStorage.setItem(this.STORAGE_KEY, String(id));
  }

  limpiarWorkitemId(): void {
    this.workitemIdActual.set(null);
    sessionStorage.removeItem(this.STORAGE_KEY);
  }

  private leerWorkitemGuardado(): number | null {
    const guardado = sessionStorage.getItem(this.STORAGE_KEY);
    return guardado ? Number(guardado) : null;
  }

  enviarDatosWorkitem(
    idCase: string | number,
    workitemId: number,
    datos: AvanzarCasoRequest,
  ): Observable<{ exito: boolean; respuesta?: string }> {
    return this.http.post<{ exito: boolean; respuesta?: string }>(
      `${this.apiUrl}/${idCase}/workitems/${workitemId}/next`,
      datos,
    );
  }

  obtenerCaso(idCase: string | number): Observable<CasoDetalleResponse> {
    return this.http.get<CasoDetalleResponse>(`${this.apiUrl}/${idCase}`);
  }

  descargarArchivo(urlBizagi: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/archivo`, {
      params: { url: urlBizagi },
      responseType: 'blob',
    });
  }

  resolverCasoAprobador(
    idCase: string | number,
    workitemId: number,
    datos: AprobarCasoRequest,
  ): Observable<{ exito: boolean; respuesta?: string }> {
    return this.http.post<{ exito: boolean; respuesta?: string }>(
      `${this.apiUrl}/${idCase}/workitems/${workitemId}/aprobar`,
      datos,
    );
  }
}
