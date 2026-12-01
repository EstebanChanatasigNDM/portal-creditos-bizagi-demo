import { Component, inject, signal, ViewChild, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CabeceraComponent } from '../../shared/cabecera/cabecera.component';
import { ActividadIngresoComponent } from '../../shared/actividad-ingreso/actividad-ingreso.component';
import { PieComponent } from '../../shared/pie/pie.component';
import { BarraAccionesComponent } from '../../shared/barra-acciones/barra-acciones.component';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ConsultaSolicitudComponent } from '../../shared/consulta-solicitud/consulta-solicitud.component';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CasoService,
  AvanzarCasoRequest,
  CasoDetalleResponse,
  Workitem,
} from '../../services/caso.service';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-ingresar-y-procesar',
  standalone: true,
  imports: [
    CommonModule,
    CabeceraComponent,
    ConsultaSolicitudComponent,
    ActividadIngresoComponent,
    PieComponent,
    BarraAccionesComponent,
    MatSnackBarModule,
    MatIcon,
  ],
  templateUrl: './ingresar-y-procesar-capacidad-de-pago.component.html',
  styleUrl: './ingresar-y-procesar-capacidad-de-pago.component.scss',
})
export class IngresarYProcesarCapacidadDePagoComponent implements OnInit {
  private snackBar = inject(MatSnackBar);
  private route = inject(ActivatedRoute);
  private casoService = inject(CasoService);
  private router = inject(Router);

  enviadoExitosamente = signal<boolean>(false);
  estadoFinalizacion = signal<'enviado' | 'cerrado' | null>(null);
  numeroCaso = signal<string | null>(null);
  workitemId = signal<number | null>(null);
  decisionAnalista = signal<string>('');
  tipoIdentificacionSeleccionado = signal<string>('');
  identificacionDeudor = signal<string>('');
  nombreDeudor = signal<string>('');
  modoRevision = signal<boolean>(false);
  soloLecturaPorEtapa = signal<boolean>(false);

  puedeEnviar = computed(
    () =>
      !this.soloLecturaPorEtapa() &&
      !!this.numeroCaso() &&
      this.decisionAnalista() === 'Preanalizado',
  );

  // Se habilita solo si eligió una opción y es distinta a Preanalizado
  puedeCerrarCaso = computed(
    () =>
      !this.soloLecturaPorEtapa() &&
      !!this.numeroCaso() &&
      this.decisionAnalista() !== '' &&
      this.decisionAnalista() !== 'Preanalizado',
  );

  @ViewChild(ConsultaSolicitudComponent) consulta!: ConsultaSolicitudComponent;
  @ViewChild(ActividadIngresoComponent) actividadIngreso!: ActividadIngresoComponent;
  @ViewChild(CabeceraComponent) cabecera!: CabeceraComponent;

  enviarInformacion(): Promise<void> {
    return this.procesarEnvioCaso(true);
  }

  cerrarCaso(): Promise<void> {
    return this.procesarEnvioCaso(false);
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const modo = params.get('modo');
      const caso = params.get('caso');

      if (modo === 'revisar') {
        this.modoRevision.set(true);
        this.soloLecturaPorEtapa.set(false);
        this.numeroCaso.set(null);
        this.decisionAnalista.set('');
        this.tipoIdentificacionSeleccionado.set('');
        this.identificacionDeudor.set('');
        this.nombreDeudor.set('');
        this.casoService.limpiarWorkitemId();
        return;
      }

      this.modoRevision.set(false);
      this.soloLecturaPorEtapa.set(false);

      if (caso) {
        this.numeroCaso.set(caso);
        this.cargarWorkitemActivo(caso);
      }
    });
  }

  onDecisionAnalistaChange(decision: string): void {
    this.decisionAnalista.set(decision);
  }

  cargarWorkitemActivo(idCase: string): void {
    this.casoService.obtenerWorkitems(idCase).subscribe({
      error: () => {
        this.snackBar.open(
          'No se pudo cargar la tarea activa del caso. Intente recargar.',
          'Cerrar',
          { duration: 5000, verticalPosition: 'top' },
        );
      },
    });
  }

  traerInformacion(numeroCaso: string): void {
    const idCase = Number(numeroCaso);
    if (!idCase || Number.isNaN(idCase)) {
      this.snackBar.open('Ingrese un Número de Caso numérico válido.', 'Cerrar', {
        duration: 4000,
        verticalPosition: 'top',
      });
      return;
    }

    this.casoService.obtenerCaso(idCase).subscribe({
      next: (caso: CasoDetalleResponse) => {
        this.estadoFinalizacion.set(null);
        this.decisionAnalista.set('');
        this.numeroCaso.set(caso.numeroCaso);
        this.tipoIdentificacionSeleccionado.set(caso.tipoIdentificacionDescripcion ?? '');
        this.tipoIdentificacionSeleccionado.set(caso.tipoIdentificacionDescripcion ?? '');
        this.identificacionDeudor.set(caso.identificacion ?? '');
        this.nombreDeudor.set(`${caso.nombres ?? ''} ${caso.apellidos ?? ''}`.trim());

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

        this.validarEtapaAnalista(idCase, caso.numeroCaso);
      },
      error: () => {
        this.snackBar.open(`No se pudo consultar el caso ${idCase}.`, 'Cerrar', {
          duration: 4000,
          verticalPosition: 'top',
        });
      },
    });
  }

  private validarEtapaAnalista(idCase: number, numeroCaso: string): void {
    this.casoService.obtenerWorkitems(idCase).subscribe({
      next: (workitems: Workitem[]) => {
        if (workitems.length === 0) {
          this.soloLecturaPorEtapa.set(true);
          this.casoService.limpiarWorkitemId();
          this.snackBar.open(
            `El caso #${numeroCaso} ya está cerrado. Se muestra solo en modo consulta.`,
            'Cerrar',
            { duration: 5000, verticalPosition: 'top' },
          );
          return;
        }

        const tareaAnalista = workitems.find(
          (w) => w.taskName?.trim().toLowerCase() === 'ingresar',
        );

        if (!tareaAnalista) {
          this.soloLecturaPorEtapa.set(true);
          this.casoService.limpiarWorkitemId();
          this.snackBar.open(
            `El caso #${numeroCaso} se encuentra en otra etapa (Aprobador). Se muestra solo en modo consulta.`,
            'Cerrar',
            { duration: 5000, verticalPosition: 'top' },
          );
          return;
        }

        this.soloLecturaPorEtapa.set(false);
        this.casoService.guardarWorkitemId(tareaAnalista.id);
      },
      error: () => {
        this.soloLecturaPorEtapa.set(true);
        this.casoService.limpiarWorkitemId();
        this.snackBar.open(
          'No se pudo verificar la etapa actual del caso en Bizagi.',
          'Cerrar',
          { duration: 5000, verticalPosition: 'top' },
        );
      },
    });
  }

  private async procesarEnvioCaso(casoAprobadoAnalista: boolean): Promise<void> {
    const idCase = this.numeroCaso();
    const workitemId = this.casoService.workitemIdActual();

    if (!idCase || !workitemId || this.soloLecturaPorEtapa()) {
      this.snackBar.open(
        'No hay una tarea activa de Analista disponible para procesar este caso.',
        'Cerrar',
        { duration: 4000, verticalPosition: 'top' },
      );
      return;
    }

    const seccionesFaltantes: string[] = [];

    if (casoAprobadoAnalista) {
      const resultado = this.actividadIngreso.validarFormularioCompleto();
      seccionesFaltantes.push(...resultado.seccionesFaltantes);

      if (!this.cabecera.tieneArchivo()) {
        seccionesFaltantes.push('Documento de Respaldo');
      }
    }

    if (!this.decisionAnalista()) {
      seccionesFaltantes.push('Decisión del Analista');
    }

    if (seccionesFaltantes.length > 0) {
      this.snackBar.open(
        `Complete los campos obligatorios en: ${seccionesFaltantes.join(', ')}.`,
        'Cerrar',
        { duration: 5000, verticalPosition: 'top' },
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const deudor = this.actividadIngreso.obtenerDatosDeudor();
    const ingresos = this.actividadIngreso.obtenerDatosIngresos();
    const capacidad = this.actividadIngreso.obtenerDatosCapacidadPago();
    const archivoRespaldo = await this.cabecera.obtenerArchivoBase64();

    const payload: AvanzarCasoRequest = {
      tipoIdentificacion: deudor.tipoIdentificacion,
      estadoCivil: deudor.estadoCivil,
      identificacion: deudor.identificacion,
      nombres: deudor.nombres,
      apellidos: deudor.apellidos,
      email: deudor.email,
      ingresos: ingresos.totalIngresos,
      egresos: ingresos.totalEgresos,
      total: ingresos.total,
      monto: capacidad.monto,
      plazo: capacidad.plazo,
      interes: capacidad.interes,
      cuota: capacidad.cuota,
      casoAprobadoAnalista,
      archivoRespaldo,
    };

    this.casoService.enviarDatosWorkitem(idCase, workitemId, payload).subscribe({
      next: () => {
        this.casoService.limpiarWorkitemId();
        this.estadoFinalizacion.set(casoAprobadoAnalista ? 'enviado' : 'cerrado');
      },
      error: () => {
        this.snackBar.open('Error al procesar la información del caso.', 'Cerrar', {
          duration: 5000,
          verticalPosition: 'top',
        });
      },
    });
  }

  volverAlInicio(): void {
    void this.router.navigate(['/inicio-analista']);
  }
}