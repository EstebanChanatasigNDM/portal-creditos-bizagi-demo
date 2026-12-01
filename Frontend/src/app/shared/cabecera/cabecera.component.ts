import { Component, inject, Input, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatInputModule } from '@angular/material/input';
import { MatIcon } from '@angular/material/icon';
import { AuthService } from '../../services/auth.service';
import { CasoService } from '../../services/caso.service';

export interface ArchivoOData {
  fileName: string;
  data: string;
}

@Component({
  selector: 'app-cabecera',
  standalone: true,
  imports: [CommonModule, MatExpansionModule, MatInputModule, MatIcon],
  templateUrl: './cabecera.component.html',
  styleUrl: './cabecera.component.scss',
})
export class CabeceraComponent {
  authService = inject(AuthService);
  private casoService = inject(CasoService);
  private cdr = inject(ChangeDetectorRef);

  @Input() tituloBanner = 'INGRESAR Y PROCESAR CAPACIDAD DE PAGO';
  @Input() soloLectura = false;

  @Input() tipoIdentificacion = '';
  @Input() identificacion = '';
  @Input() nombre = '';
  @Input() fecha = this.obtenerFechaActual();
  @Input() numeroCaso: string | null = null;

  archivoSeleccionado: File | null = null;
  nombreArchivo = '';
  urlArchivoBizagi: string | null = null;

  cargarDatosCabecera(datos: {
    numeroCaso: string | null;
    tipoIdentificacion?: string;
    identificacion: string;
    nombre: string;
    fecha?: string | null;
    archivo?: { fileName: string; url: string } | null;
  }): void {
    this.numeroCaso = datos.numeroCaso;
    this.tipoIdentificacion = datos.tipoIdentificacion ?? '';
    this.identificacion = datos.identificacion;
    this.nombre = datos.nombre;
    if (datos.fecha) {
      this.fecha = this.formatearFechaBizagi(datos.fecha);
    }
    this.archivoSeleccionado = null;
    this.nombreArchivo = datos.archivo?.fileName ?? '';
    this.urlArchivoBizagi = datos.archivo?.url ?? null;

    this.cdr.detectChanges();
  }

  private formatearFechaBizagi(fechaIso: string): string {
    const fecha = new Date(fechaIso);
    if (Number.isNaN(fecha.getTime())) return fechaIso;
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const anio = fecha.getFullYear();
    return `${dia}/${mes}/${anio}`;
  }

  onArchivoSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.archivoSeleccionado = input.files[0];
      this.nombreArchivo = this.archivoSeleccionado.name;
      this.urlArchivoBizagi = null;
    }
  }

 limpiarArchivo(input: HTMLInputElement): void {
    this.archivoSeleccionado = null;
    this.nombreArchivo = '';
    this.urlArchivoBizagi = null;
    input.value = '';
  }

  obtenerArchivoBase64(): Promise<ArchivoOData | null> {
    return new Promise((resolve, reject) => {
      if (!this.archivoSeleccionado) {
        resolve(null);
        return;
      }

      const file = this.archivoSeleccionado;
      const reader = new FileReader();

      reader.onload = () => {
        const resultado = reader.result as string;
        const indice = resultado.indexOf(';base64,');
        const base64Limpio = (indice !== -1 ? resultado.substring(indice + 8) : resultado).replace(
          /\s/g,
          '',
        );

        resolve({
          fileName: file.name,
          data: base64Limpio,
        });
      };

      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
  }
  private obtenerFechaActual(): string {
    const hoy = new Date();
    const dia = String(hoy.getDate()).padStart(2, '0');
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const anio = hoy.getFullYear();
    return `${dia}/${mes}/${anio}`;
  }

  descargarArchivo(event: Event): void {
    event.stopPropagation();
    if (!this.urlArchivoBizagi) return;

    this.casoService.descargarArchivo(this.urlArchivoBizagi).subscribe({
      next: (blob) => {
        const urlBlob = window.URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = urlBlob;
        enlace.download = this.nombreArchivo || 'respaldo';
        enlace.click();
        window.URL.revokeObjectURL(urlBlob);
      },
      error: (err) => console.error('Error al descargar respaldo:', err),
    });
  }

  tieneArchivo(): boolean {
    return this.archivoSeleccionado !== null || !!this.urlArchivoBizagi;
  }
}
