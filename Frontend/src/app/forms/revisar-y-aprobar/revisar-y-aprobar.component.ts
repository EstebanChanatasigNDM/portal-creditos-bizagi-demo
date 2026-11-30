import { Component, inject, signal, ViewChild, TemplateRef } from '@angular/core';
import { CabeceraComponent } from '../../shared/cabecera/cabecera.component';
import { ActividadIngresoComponent } from '../../shared/actividad-ingreso/actividad-ingreso.component';
import { PieComponent } from '../../shared/pie/pie.component';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { BarraAccionesComponent } from '../../shared/barra-acciones/barra-acciones.component';
import { ConsultaSolicitudComponent } from '../../shared/consulta-solicitud/consulta-solicitud.component';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CasoService, CasoDetalleResponse } from '../../services/caso.service';

@Component({
  imports: [
    CabeceraComponent,
    ActividadIngresoComponent,
    PieComponent,
    BarraAccionesComponent,
    MatSnackBarModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    ConsultaSolicitudComponent,
  ],
  selector: 'app-revisar-y-aprobar',
  styleUrl: './revisar-y-aprobar.component.scss',
  templateUrl: './revisar-y-aprobar.component.html',
})
export class RevisarYAprobarComponent {
  private snackBar = inject(MatSnackBar);
  private casoService = inject(CasoService);
  private dialog = inject(MatDialog);

  numeroCasoActual = signal<string | null>(null);
  numeroCasoAprobado = signal<string>('');
  fueAprobadoModal = signal<boolean>(true);
  puedeAprobar = signal(false);
  puedeCerrarCaso = signal(false);
  casoFinalizado = signal(false);

  @ViewChild('dialogAprobado') dialogAprobado!: TemplateRef<unknown>;
  @ViewChild(ConsultaSolicitudComponent) consulta!: ConsultaSolicitudComponent;
  @ViewChild(CabeceraComponent) cabecera!: CabeceraComponent;
  @ViewChild(ActividadIngresoComponent) actividadIngreso!: ActividadIngresoComponent;
  @ViewChild(PieComponent) pie!: PieComponent;

  traerInformacion(numeroCaso: string): void {
    
    const idCase = Number(numeroCaso);
    this.casoFinalizado.set(false);
    if (!idCase || Number.isNaN(idCase)) {
      this.snackBar.open('Ingrese un Número de Caso numérico válido.', 'Cerrar', {
        duration: 4000,
        verticalPosition: 'top',
      });
      return;
    }

    this.casoService.obtenerCaso(idCase).subscribe({
      next: (caso: CasoDetalleResponse) => {
        this.numeroCasoActual.set(caso.numeroCaso);

        // Obtiene y guarda el workitemId activo de la tarea del Aprobador
        this.casoService.obtenerWorkitems(idCase).subscribe();

        this.cabecera.cargarDatosCabecera({
          numeroCaso: caso.numeroCaso,
          tipoIdentificacion: caso.tipoIdentificacionDescripcion ?? '',
          identificacion: caso.identificacion,
          nombre: `${caso.nombres} ${caso.apellidos}`.trim(),
          fecha: caso.fechaCreacion,
          archivo: caso.respaldo,
        });

        this.actividadIngreso.cargarDatosCaso({

          numeroCaso: caso.numeroCaso,
          identificacion: caso.identificacion,
          nombres: caso.nombres,
          apellidos: caso.apellidos,
          email: caso.email,
          tipoIdentificacion: caso.tipoIdentificacion,
          estadoCivil: caso.estadoCivil,
          ingresos: caso.ingresos,
          egresos: caso.egresos,
          total: caso.total,
          monto: caso.monto,
          plazo: caso.plazo,
          interes: caso.interes,
          cuota: caso.cuota,
        });
      },
      error: () => {
        this.snackBar.open(`No se pudo consultar el caso ${idCase}.`, 'Cerrar', {
          duration: 4000,
          verticalPosition: 'top',
        });
      },
    });
  }

  onDecisionAprobadorChange(decision: string): void {
    this.puedeAprobar.set(decision === 'Sí');
    this.puedeCerrarCaso.set(decision === 'No');
  }

  aprobarCaso(): void {
    this.procesarResolucionAprobador(true);
  }

  cerrarCaso(): void {
    this.procesarResolucionAprobador(false);
  }

  private procesarResolucionAprobador(casoAprobado: boolean): void {
    if (!this.consulta.validarSolicitud()) {
      this.snackBar.open('El Número de Caso es obligatorio para continuar.', 'Cerrar', {
        duration: 4000,
        verticalPosition: 'top',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const idCase = this.numeroCasoActual();
    const workitemId = this.casoService.workitemIdActual();

    if (!idCase || !workitemId) {
      this.snackBar.open('No se encontró una actividad pendiente para este caso.', 'Cerrar', {
        duration: 4000,
        verticalPosition: 'top',
      });
      return;
    }

    this.casoService.resolverCasoAprobador(idCase, workitemId, { casoAprobado }).subscribe({
      next: () => {
        this.casoService.limpiarWorkitemId();
        this.numeroCasoAprobado.set(idCase);
        this.fueAprobadoModal.set(casoAprobado);
        if (casoAprobado) {
          this.casoFinalizado.set(true);
        }
        const ref = this.dialog.open(this.dialogAprobado, {
          width: '420px',
          disableClose: true,
          autoFocus: false,
        });

        ref.afterClosed().subscribe(() => {
          this.puedeAprobar.set(false);
          this.puedeCerrarCaso.set(false);
          this.numeroCasoActual.set(null);
        });
      },
      error: () => {
        this.snackBar.open('Error al procesar la resolución del caso.', 'Cerrar', {
          duration: 5000,
          verticalPosition: 'top',
        });
      },
    });
  }
}
