import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BarraAccionesComponent } from './barra-acciones.component';

describe('BarraAccionesComponent', () => {
  let component: BarraAccionesComponent;
  let fixture: ComponentFixture<BarraAccionesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BarraAccionesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(BarraAccionesComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
