import { Component, Input, OnInit, inject, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

// Angular Material
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';

@Component({
  selector: 'app-pie',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatSelectModule,
    MatInputModule,
  ],
  templateUrl: './pie.component.html',
  styleUrl: './pie.component.scss',
})
export class PieComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  decisionesAnalista: string[] = ['Preanalizado', 'Negado', 'Devuelto', 'Desistido'];
  decisionesAprobador: string[] = ['Sí', 'No'];

  //Cambios de combos de los usuarios
  @Output() decisionAnalistaChange = new EventEmitter<string>();
  @Output() decisionAprobadorChange = new EventEmitter<string>();

  pieForm: FormGroup = this.fb.group({
    decisionAnalista: ['', Validators.required],
    observaciones: [''],
    decisionAprobador: ['', Validators.required],
    observacionAprobador: [''],
  });

  private _esAprobador = false;
  private _bloqueado = false;

  @Input() set esAprobador(valor: boolean) {
    this._esAprobador = valor;
    this.actualizarPermisos();
  }
  @Input() set bloqueado(valor: boolean) {
    this._bloqueado = valor;
    this.actualizarPermisos();
  }
  get esAprobador(): boolean {
    return this._esAprobador;
  }

  ngOnInit() {
    this.actualizarPermisos();

    this.pieForm.get('decisionAnalista')?.valueChanges.subscribe((valor) => {
      this.decisionAnalistaChange.emit(valor ?? '');
    });

    this.pieForm.get('decisionAprobador')?.valueChanges.subscribe((valor) => {
      this.decisionAprobadorChange.emit(valor ?? '');
    });
  }

  private actualizarPermisos() {
    if (this._bloqueado) {
      this.pieForm.disable({ emitEvent: false });
      return;
    }
    if (this._esAprobador) {
      this.pieForm.patchValue({
        decisionAnalista: 'Preanalizado',
        observaciones: 'APROBADO, POR FAVOR VALIDAR',
      });

      // Bloquea lo del Analista
      this.pieForm.get('decisionAnalista')?.disable();
      this.pieForm.get('observaciones')?.disable();
      // Habilita lo del Aprobador
      this.pieForm.get('decisionAprobador')?.enable();
      this.pieForm.get('observacionAprobador')?.enable();
    } else {
      // Habilita lo del Analista
      this.pieForm.get('decisionAnalista')?.enable();
      this.pieForm.get('observaciones')?.enable();
      // Bloquea lo del Aprobador
      this.pieForm.get('decisionAprobador')?.disable();
      this.pieForm.get('observacionAprobador')?.disable();
    }
  }
  get bloqueado(): boolean {
    return this._bloqueado;
  }
}
