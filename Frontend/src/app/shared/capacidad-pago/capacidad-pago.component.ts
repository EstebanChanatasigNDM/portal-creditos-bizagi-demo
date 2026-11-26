import { Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

// Angular Material
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-capacidad-pago',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './capacidad-pago.component.html',
  styleUrl: './capacidad-pago.component.scss',
})
export class CapacidadPagoComponent {
  private fb = inject(FormBuilder);

  @Input() set soloLectura(valor: boolean) {
    if (valor) {
      this.capacidadForm.patchValue({
        Monto: 25000,
        Plazo: 48,
        Interes: 12,
      });
      this.calcularCuota();
      this.capacidadForm.disable();
    } else {
      this.capacidadForm.enable();
      this.capacidadForm.get('Cuota')?.disable();
    }
  }
  capacidadForm: FormGroup = this.fb.group({
    Monto: [null, [Validators.required, Validators.min(1)]],
    Plazo: [null, [Validators.required, Validators.min(1)]],
    Interes: [null, [Validators.required, Validators.min(0)]],
    Cuota: [{ value: '0.00', disabled: true }],
  });

  constructor() {
    this.capacidadForm.get('Monto')?.valueChanges.subscribe(() => this.calcularCuota());
    this.capacidadForm.get('Plazo')?.valueChanges.subscribe(() => this.calcularCuota());
    this.capacidadForm.get('Interes')?.valueChanges.subscribe(() => this.calcularCuota());
  }

  private calcularCuota() {
    const monto = Number(this.capacidadForm.get('Monto')?.value) || 0;
    const plazo = Number(this.capacidadForm.get('Plazo')?.value) || 0;
    const interesAnual = Number(this.capacidadForm.get('Interes')?.value) || 0;

    if (monto <= 0 || plazo <= 0) {
      this.capacidadForm.get('Cuota')?.setValue('0.00', { emitEvent: false });
      return;
    }

    let cuotaCalculada = 0;

    if (interesAnual === 0) {
      cuotaCalculada = monto / plazo;
    } else {
      const tasaMensual = interesAnual / 100 / 12;
      const factor = Math.pow(1 + tasaMensual, plazo);
      cuotaCalculada = (monto * (tasaMensual * factor)) / (factor - 1);
    }

    this.capacidadForm.get('Cuota')?.setValue(cuotaCalculada.toFixed(2), {
      emitEvent: false,
    });
  }

  obtenerDatosCapacidad(): {
    plazo: number;
    interes: number;
    cuota: number;
    monto: number;
  } {
    const valores = this.capacidadForm.getRawValue();

    return {
      monto: Number(valores.Monto) || 0,
      plazo: Number(valores.Plazo) || 0,
      interes: Number(valores.Interes) || 0,
      cuota: Number(valores.Cuota) || 0,
    };
  }

  cargarDatosCapacidad(monto: number, plazo: number, interes: number, cuota?: number): void {
    this.capacidadForm.patchValue(
      {
        Monto: monto,
        Plazo: plazo,
        Interes: interes,
        Cuota: cuota != null ? cuota.toFixed(2) : '0.00',
      },
      { emitEvent: false },
    );

    if (cuota == null) {
      this.calcularCuota();
    }
  }

  validar(): boolean {
    this.capacidadForm.markAllAsTouched();
    this.capacidadForm.updateValueAndValidity();
    return this.capacidadForm.valid;
  }
}
