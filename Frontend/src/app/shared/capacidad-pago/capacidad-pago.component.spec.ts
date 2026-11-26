import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CapacidadPago } from './capacidad-pago.component';

describe('CapacidadPago', () => {
  let component: CapacidadPago;
  let fixture: ComponentFixture<CapacidadPago>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CapacidadPago],
    }).compileComponents();

    fixture = TestBed.createComponent(CapacidadPago);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
