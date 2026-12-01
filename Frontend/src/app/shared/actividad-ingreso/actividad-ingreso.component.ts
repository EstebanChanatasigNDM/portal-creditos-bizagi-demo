import { Component, EventEmitter, inject, Input, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

// Módulos de Angular Material
import { MatTabsModule } from '@angular/material/tabs';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';

import { IngresosComponent } from '../ingresos/ingresos.component';
import { CapacidadPagoComponent } from '../capacidad-pago/capacidad-pago.component';
import {
  CatalogosService,
  CatalogoOpcion,
  CatalogosResponse,
} from '../../services/catalogos.service';

@Component({
  selector: 'app-actividad-ingreso',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    IngresosComponent,
    CapacidadPagoComponent,
  ],
  templateUrl: './actividad-ingreso.component.html',
  styleUrl: './actividad-ingreso.component.scss',
})
export class ActividadIngresoComponent implements OnInit {
  private fb = inject(FormBuilder);
  private catalogosService = inject(CatalogosService);
  private snackBar = inject(MatSnackBar);
  private _soloLectura = false;

  datosGeneralesForm: FormGroup;

  tiposIdentificacion: CatalogoOpcion[] = [];
  estadosCiviles: CatalogoOpcion[] = [];
  actualizandoCatalogos = false;

  @Input() numeroCaso: string | null = null;
  @Output() tipoIdentificacionChange = new EventEmitter<string>();
  @Output() identificacionChange = new EventEmitter<string>();
  @Output() nombreCompletoChange = new EventEmitter<string>();

  @ViewChild(IngresosComponent) ingresos!: IngresosComponent;
  @ViewChild(CapacidadPagoComponent) capacidad!: CapacidadPagoComponent;

  // Listas temporales
  tiposOriginacion = ['RENOVACIÓN', 'RECUPERACIONES', 'NOVACIÓN', 'ORIGINACIÓN'];
  canalesIngreso = ['PROMETEUS', 'BIZAGI'];
  nivelesInstruccion = [
    'POSTGRADO',
    'PRIMARIO',
    'SECUNDARIO',
    'UNIVERSITARIO',
    'TÉCNICO/TECNÓLOGO',
    'SIN ESTUDIOS',
    'NO ESPECIFICADO',
  ];
  tiposActividad = ['DEPENDIENTE', 'INDEPENDIENTE', 'NO TRABAJA', 'NO ESPECIFICADO', 'JUBILADO'];
  provincias = [
    'PICHINCHA',
    'COTOPAXI',
    'TUNGURAGUA',
    'CAÑAR',
    'CHIMBORAZO',
    'AZUAY',
    'GUAYAS',
    'ESMERALDAS',
    'STO. DOMINGO',
    'ZAMORA',
    'GALÁPAGOS',
    'ORELLANA',
  ];
  tiposProducto = [
    'TARJETA CRÉDITO',
    'CRÉDITO AUTOMOTRIZ',
    'CRÉDITO COMERCIAL',
    'CRÉDITO PHV TERRENO',
    'CRÉDITO PHV VIVIENDA',
  ];

  private readonly controlesConyuge = [
    'conyugeTipoIdentificacion',
    'conyugeIdentificacion',
    'conyugeNombres',
    'conyugeApellidos',
    'conyugeNivelInstruccion',
    'conyugeTipoActividad',
    'conyugeProvinciaResidencia',
  ];

  constructor() {
    this.datosGeneralesForm = this.fb.group({
      // --- DEUDOR ---
      tipoIdentificacion: [null as number | null, Validators.required],
      identificacion: ['', Validators.required],
      nombres: ['', Validators.required],
      apellidos: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      estadoCivil: [null as number | null, Validators.required],
      nivelInstruccion: ['', Validators.required],
      tipoActividad: ['', Validators.required],
      provinciaResidencia: ['', Validators.required],
      tipoProducto: ['', Validators.required],
      segmentoCliente: [{ value: 'PERSONA CLUSTER 1', disabled: true }],
      estado: [{ value: '', disabled: true }],
      secuencial: [{ value: '001', disabled: true }],
      // --- CÓNYUGE ---
      conyugeTipoIdentificacion: [
        { value: null as number | null, disabled: true },
        Validators.required,
      ],
      conyugeIdentificacion: [{ value: '', disabled: true }, Validators.required],
      conyugeNombres: [{ value: '', disabled: true }, Validators.required],
      conyugeApellidos: [{ value: '', disabled: true }, Validators.required],
      conyugeNivelInstruccion: [{ value: '', disabled: true }, Validators.required],
      conyugeTipoActividad: [{ value: '', disabled: true }, Validators.required],
      conyugeProvinciaResidencia: [{ value: '', disabled: true }, Validators.required],
      conyugeSegmentoCliente: [{ value: 'N/E', disabled: true }],
    });
  }

  ngOnInit(): void {
    this.catalogosService.obtenerCatalogos().subscribe({
      next: (res) => this.aplicarCatalogos(res),
      error: (err) => console.error('Error al cargar catálogos:', err),
    });

    this.datosGeneralesForm.get('tipoIdentificacion')?.valueChanges.subscribe((codigo) => {
      const opcion = this.tiposIdentificacion.find((t) => t.codigo === codigo);
      this.tipoIdentificacionChange.emit(opcion?.descripcion ?? '');
    });
    this.datosGeneralesForm.get('identificacion')?.valueChanges.subscribe((valor) => {
      this.identificacionChange.emit((valor ?? '').trim());
    });

    this.datosGeneralesForm.get('nombres')?.valueChanges.subscribe(() => {
      this.emitirNombreCompleto();
    });

    this.datosGeneralesForm.get('apellidos')?.valueChanges.subscribe(() => {
      this.emitirNombreCompleto();
    });

    this.datosGeneralesForm.get('estadoCivil')?.valueChanges.subscribe(() => {
      this.actualizarEstadoControlesConyuge();
    });
  }

  actualizarCatalogos(): void {
    if (this.actualizandoCatalogos) return;

    this.actualizandoCatalogos = true;

    this.catalogosService
      .refrescarCatalogos()
      .pipe(finalize(() => (this.actualizandoCatalogos = false)))
      .subscribe({
        next: (res) => {
          this.aplicarCatalogos(res);
          this.snackBar.open('Catálogos actualizados desde Bizagi.', 'Cerrar', {
            duration: 3000,
          });
        },
        error: (err) => {
          console.error('Error al actualizar catálogos:', err);
          this.snackBar.open('No se pudieron actualizar los catálogos.', 'Cerrar', {
            duration: 4000,
          });
        },
      });
  }

  private aplicarCatalogos(res: CatalogosResponse): void {
    this.tiposIdentificacion = res.tiposIdentificacion ?? [];
    this.estadosCiviles = res.estadosCiviles ?? [];

    // Limpiar selección solo si el código elegido dejó de existir en Bizagi
    this.sincronizarControlCatalogo('tipoIdentificacion', this.tiposIdentificacion);
    this.sincronizarControlCatalogo('conyugeTipoIdentificacion', this.tiposIdentificacion);
    this.sincronizarControlCatalogo('estadoCivil', this.estadosCiviles);

    // Actualizar descripción hacia la cabecera y estado de campos del cónyuge
    const codigoTipoId = this.datosGeneralesForm.get('tipoIdentificacion')?.value;
    const opcionTipoId = this.tiposIdentificacion.find((t) => t.codigo === codigoTipoId);
    this.tipoIdentificacionChange.emit(opcionTipoId?.descripcion ?? '');

    this.actualizarEstadoControlesConyuge();
  }

  private sincronizarControlCatalogo(nombreControl: string, opciones: CatalogoOpcion[]): void {
    const control = this.datosGeneralesForm.get(nombreControl);
    const valorActual = control?.value;

    if (valorActual !== null && valorActual !== undefined) {
      const sigueExistiendo = opciones.some((op) => op.codigo === valorActual);
      if (!sigueExistiendo) {
        control?.setValue(null, { emitEvent: false });
      }
    }
  }
  private emitirNombreCompleto(): void {
    const nombres = (this.datosGeneralesForm.get('nombres')?.value ?? '').trim();
    const apellidos = (this.datosGeneralesForm.get('apellidos')?.value ?? '').trim();
    this.nombreCompletoChange.emit(`${nombres} ${apellidos}`.trim());
  }

  @Input() set soloLectura(valor: boolean) {
    this._soloLectura = valor;
    if (valor) {
      this.datosGeneralesForm.disable({ emitEvent: false });
    } else {
      this.datosGeneralesForm.enable({ emitEvent: false });
      this.datosGeneralesForm.get('segmentoCliente')?.disable({ emitEvent: false });
      this.datosGeneralesForm.get('estado')?.disable({ emitEvent: false });
      this.datosGeneralesForm.get('secuencial')?.disable({ emitEvent: false });
      this.datosGeneralesForm.get('conyugeSegmentoCliente')?.disable({ emitEvent: false });
      this.actualizarEstadoControlesConyuge();
    }
  }

  get soloLectura(): boolean {
    return this._soloLectura;
  }

  get mostrarConyuge(): boolean {
    const codigoEstado = this.datosGeneralesForm.get('estadoCivil')?.value;
    return [2, 3].includes(codigoEstado);
  }

  private actualizarEstadoControlesConyuge(): void {
    if (this._soloLectura) return;

    const habilitar = this.mostrarConyuge;
    for (const nombre of this.controlesConyuge) {
      const control = this.datosGeneralesForm.get(nombre);
      if (habilitar) {
        control?.enable({ emitEvent: false });
      } else {
        control?.disable({ emitEvent: false });
      }
    }
  }

  obtenerDatosDeudor(): {
    nombres: string;
    apellidos: string;
    email: string;
    identificacion: string;
    estadoCivil: number | null;
    tipoIdentificacion: number | null;
  } {
    const { nombres, apellidos, email, identificacion, estadoCivil, tipoIdentificacion } =
      this.datosGeneralesForm.getRawValue();

    return {
      nombres: (nombres ?? '').trim(),
      apellidos: (apellidos ?? '').trim(),
      email: (email ?? '').trim(),
      identificacion: (identificacion ?? '').trim(),
      estadoCivil: estadoCivil ?? null,
      tipoIdentificacion: tipoIdentificacion ?? null,
    };
  }

  obtenerDatosIngresos(): {
    totalIngresos: number;
    totalEgresos: number;
    total: number;
  } {
    return (
      this.ingresos?.obtenerDatosIngresos() ?? {
        totalIngresos: 0,
        totalEgresos: 0,
        total: 0,
      }
    );
  }

  obtenerDatosCapacidadPago(): {
    monto: number;
    plazo: number;
    interes: number;
    cuota: number;
  } {
    return (
      this.capacidad?.obtenerDatosCapacidad() ?? {
        monto: 0,
        plazo: 0,
        interes: 0,
        cuota: 0,
      }
    );
  }

  cargarDatosCaso(datos: {
    numeroCaso: string | null;
    identificacion: string;
    nombres: string;
    apellidos: string;
    email: string;
    tipoIdentificacion?: number | null;
    estadoCivil?: number | null;
    ingresos: number;
    egresos: number;
    total: number;
    monto: number;
    plazo: number;
    interes: number;
    cuota: number;
  }): void {
    this.numeroCaso = datos.numeroCaso;

    this.datosGeneralesForm.patchValue({
      identificacion: datos.identificacion,
      nombres: datos.nombres,
      apellidos: datos.apellidos,
      email: datos.email ?? '',
      tipoIdentificacion: datos.tipoIdentificacion ?? null,
      estadoCivil: datos.estadoCivil ?? null,
    });

    this.ingresos?.cargarDatosIngresos(datos.ingresos, datos.egresos, datos.total);
    this.capacidad?.cargarDatosCapacidad(datos.monto, datos.plazo, datos.interes, datos.cuota);
  }

  validarFormularioCompleto(): { valido: boolean; seccionesFaltantes: string[] } {
    const seccionesFaltantes: string[] = [];

    this.datosGeneralesForm.markAllAsTouched();
    this.datosGeneralesForm.updateValueAndValidity();
    if (this.datosGeneralesForm.invalid) {
      seccionesFaltantes.push('Datos Generales');
    }

    if (this.ingresos && !this.ingresos.validar()) {
      seccionesFaltantes.push('Ingresos y Egresos');
    }

    if (this.capacidad && !this.capacidad.validar()) {
      seccionesFaltantes.push('Solicitud de Crédito');
    }

    return {
      valido: seccionesFaltantes.length === 0,
      seccionesFaltantes,
    };
  }
}
