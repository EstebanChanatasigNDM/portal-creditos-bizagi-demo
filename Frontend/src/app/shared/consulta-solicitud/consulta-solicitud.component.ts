import { Component, Output, EventEmitter, signal, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-consulta-solicitud',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './consulta-solicitud.component.html',
  styleUrl: './consulta-solicitud.component.scss',
})
export class ConsultaSolicitudComponent {
  @Output() onTraer = new EventEmitter<string>();
  private _bloqueado = false;

  solicitudControl = new FormControl('', [Validators.required]);
  casoActual = signal<string | null>(null);

  @Input() set numeroCaso(valor: string | null) {
    this.casoActual.set(valor);
    if (valor) {
      this.solicitudControl.setValue(valor);
    }
  }

  @Input() set bloqueado(valor: boolean) {
    this._bloqueado = valor;
    if (valor) {
      this.solicitudControl.disable({ emitEvent: false });
    } else {
      this.solicitudControl.enable({ emitEvent: false });
    }
  }

  get bloqueado(): boolean {
    return this._bloqueado;
  }

  traer() {
    if (this._bloqueado) return;

    if (this.validarSolicitud()) {
      const numero = this.obtenerNumeroSolicitud();
      this.casoActual.set(numero);
      this.onTraer.emit(numero);
    }
  }

  establecerNumeroSolicitud(numero: string): void {
    this.casoActual.set(numero);
    this.solicitudControl.setValue(numero);
  }

  validarSolicitud(): boolean {
    this.solicitudControl.markAsTouched();
    this.solicitudControl.updateValueAndValidity();
    return this.solicitudControl.valid;
  }

  obtenerNumeroSolicitud(): string {
    return (this.solicitudControl.value || '').trim();
  }
}