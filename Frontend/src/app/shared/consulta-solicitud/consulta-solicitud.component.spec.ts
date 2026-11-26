import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConsultaSolicitudComponent } from './consulta-solicitud.component';

describe('ConsultaSolicitudComponent', () => {
  let component: ConsultaSolicitudComponent;
  let fixture: ComponentFixture<ConsultaSolicitudComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsultaSolicitudComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsultaSolicitudComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
