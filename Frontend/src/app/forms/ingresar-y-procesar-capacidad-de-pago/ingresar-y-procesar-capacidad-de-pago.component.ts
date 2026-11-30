import { Component, inject, signal, ViewChild, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CabeceraComponent } from '../../shared/cabecera/cabecera.component';
import { ActividadIngresoComponent } from '../../shared/actividad-ingreso/actividad-ingreso.component';
import { PieComponent } from '../../shared/pie/pie.component';
import { BarraAccionesComponent } from '../../shared/barra-acciones/barra-acciones.component';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ConsultaSolicitudComponent } from '../../shared/consulta-solicitud/consulta-solicitud.component';
import { ActivatedRoute, Router } from '@angular/router';
import { CasoService, AvanzarCasoRequest } from '../../services/caso.service';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'app-ingresar-y-procesar',
  standalone: true,
  imports: [
    CommonModule,
    CabeceraComponent,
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
  puedeEnviar = computed(() => this.decisionAnalista() === 'Preanalizado');
  decisionAnalista = signal<string>('');
  tipoIdentificacionSeleccionado = signal<string>('');

  @ViewChild(ConsultaSolicitudComponent) consulta!: ConsultaSolicitudComponent;
  @ViewChild(ActividadIngresoComponent) actividadIngreso!: ActividadIngresoComponent;
  @ViewChild(CabeceraComponent) cabecera!: CabeceraComponent;

  // Se habilita solo si eligió una opción y es distinta a Preanalizado
  puedeCerrarCaso = computed(
    () => this.decisionAnalista() !== '' && this.decisionAnalista() !== 'Preanalizado',
  );

  enviarInformacion(): Promise<void> {
    return this.procesarEnvioCaso(true);
  }

  cerrarCaso(): Promise<void> {
    return this.procesarEnvioCaso(false);
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const caso = params.get('caso');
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

  private async procesarEnvioCaso(casoAprobadoAnalista: boolean): Promise<void> {
    const idCase = this.numeroCaso();
    const workitemId = this.casoService.workitemIdActual();

    if (!idCase || !workitemId) {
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
