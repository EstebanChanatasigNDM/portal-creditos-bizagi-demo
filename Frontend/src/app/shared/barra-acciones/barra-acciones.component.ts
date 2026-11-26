import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-barra-acciones',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  templateUrl: './barra-acciones.component.html',
  styleUrl: './barra-acciones.component.scss',
})
export class BarraAccionesComponent {
  @Input() esAprobador: boolean = false;
  @Input() deshabilitado: boolean = false;
  @Output() onEnviar = new EventEmitter<void>();
  @Input() puedeCerrarCaso = false;
  @Output() cerrarCaso = new EventEmitter<void>();
}
