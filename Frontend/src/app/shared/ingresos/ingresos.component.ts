import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  FormGroupDirective,
  Validators,
} from '@angular/forms';
// Angular Material
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';

export interface DetalleActividad {
  Empresa: string;
  Ruc: string;
  Cargo: string;
  FechaIngreso: string;
}

@Component({
  selector: 'app-ingresos',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatTableModule,
    MatIconModule,
  ],
  templateUrl: './ingresos.component.html',
  styleUrl: './ingresos.component.scss',
})
export class IngresosComponent {
  private fb = inject(FormBuilder);
  private _soloLectura = false;

  @Input() titulo: string = 'DEUDOR';

  @Input() set soloLectura(valor: boolean) {
    this._soloLectura = valor;
    if (valor) {
      this.cargarDatosPorDefecto();
      this.actividadForm.disable();
      this.resumenForm.disable();
    } else {
      this.actividadForm.enable();
      this.resumenForm.enable();
      this.resumenForm.get('Total')?.disable();
    }
  }

  get soloLectura(): boolean {
    return this._soloLectura;
  }

  private cargarDatosPorDefecto() {
    const cargos = [
      'Analista Comercial',
      'Coordinador Operativo',
      'Asesor de Ventas',
      'Especialista Administrativo',
    ];
    const cargoAleatorio = cargos[Math.floor(Math.random() * cargos.length)];
    const rucAleatorio = `179${Math.floor(1000000 + Math.random() * 9000000)}001`;

    this.resumenForm.patchValue({
      Ingresos: 1000,
      Egresos: 300,
    });
    this.calcularTotal();
  }
  // Columnas requeridas
  displayedColumns: string[] = ['Empresa', 'Ruc', 'Cargo', 'FechaIngreso', 'acciones'];
  actividades: DetalleActividad[] = [];

  // Formulario para agregar una fila a la colección
  actividadForm: FormGroup = this.fb.group({
    Empresa: ['', Validators.required],
    Ruc: ['', [Validators.required, Validators.minLength(10)]],
    Cargo: ['', Validators.required],
    FechaIngreso: ['', Validators.required],
  });

  // Resumen financiero
  resumenForm: FormGroup = this.fb.group({
    Ingresos: [null, [Validators.required, Validators.min(0)]],
    Egresos: [null, [Validators.required, Validators.min(0)]],
    Total: [{ value: '0.00', disabled: true }],
  });

  constructor() {
    // Recalcula Total automáticamente cuando cambian Ingresos o Egresos
    this.resumenForm.get('Ingresos')?.valueChanges.subscribe(() => this.calcularTotal());
    this.resumenForm.get('Egresos')?.valueChanges.subscribe(() => this.calcularTotal());
  }

  agregarActividad(formDirective: FormGroupDirective) {
    if (this.actividadForm.invalid) {
      this.actividadForm.markAllAsTouched();
      return;
    }

    const nuevaFila: DetalleActividad = { ...this.actividadForm.value };
    this.actividades = [...this.actividades, nuevaFila];

    // Limpia los valores
    formDirective.resetForm({
      Empresa: '',
      Ruc: '',
      Cargo: '',
      FechaIngreso: '',
    });
    this.actividadForm.markAsPristine();
    this.actividadForm.markAsUntouched();
  }

  eliminarActividad(index: number) {
    this.actividades = this.actividades.filter((_, i) => i !== index);
  }

  private calcularTotal() {
    const ingresos = Number(this.resumenForm.get('Ingresos')?.value) || 0;
    const egresos = Number(this.resumenForm.get('Egresos')?.value) || 0;
    const neto = ingresos - egresos;

    this.resumenForm.get('Total')?.setValue(neto.toFixed(2), {
      emitEvent: false,
    });
  }

  obtenerDatosIngresos(): {
    totalIngresos: number;
    totalEgresos: number;
    total: number;
  } {
    const valores = this.resumenForm.getRawValue();

    return {
      totalIngresos: Number(valores.Ingresos) || 0,
      totalEgresos: Number(valores.Egresos) || 0,
      total: Number(valores.Total) || 0,
    };
  }

  cargarDatosIngresos(ingresos: number, egresos: number, total?: number): void {
    const neto = total ?? ingresos - egresos;
    this.resumenForm.patchValue(
      {
        Ingresos: ingresos,
        Egresos: egresos,
        Total: neto.toFixed(2),
      },
      { emitEvent: false },
    );
  }

  validar(): boolean {
    this.resumenForm.markAllAsTouched();
    this.resumenForm.updateValueAndValidity();
    return this.resumenForm.valid;
  }
}
