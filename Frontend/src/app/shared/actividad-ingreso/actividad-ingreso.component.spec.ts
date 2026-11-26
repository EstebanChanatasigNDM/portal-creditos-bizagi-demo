import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActividadIngresoComponent } from './actividad-ingreso.component';
import { MatButtonModule } from '@angular/material/button';

describe('ActividadIngreso', () => {
  let component: ActividadIngresoComponent;
  let fixture: ComponentFixture<ActividadIngresoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActividadIngresoComponent, MatButtonModule],
    }).compileComponents();

    fixture = TestBed.createComponent(ActividadIngresoComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
