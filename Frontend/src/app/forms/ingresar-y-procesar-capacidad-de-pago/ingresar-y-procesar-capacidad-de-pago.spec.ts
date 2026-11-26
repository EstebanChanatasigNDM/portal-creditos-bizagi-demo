

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IngresarYProcesarCapacidadDePagoComponent } from './ingresar-y-procesar-capacidad-de-pago.component';

describe('IngresarYProcesarCapacidadDePago', () => {
  let component: IngresarYProcesarCapacidadDePagoComponent;
  let fixture: ComponentFixture<IngresarYProcesarCapacidadDePagoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IngresarYProcesarCapacidadDePagoComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresarYProcesarCapacidadDePagoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
