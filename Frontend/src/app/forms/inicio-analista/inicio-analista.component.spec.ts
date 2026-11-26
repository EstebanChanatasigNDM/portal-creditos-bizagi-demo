import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InicioAnalistaComponent } from './inicio-analista.component';

describe('InicioAnalistaComponent', () => {
  let component: InicioAnalistaComponent;
  let fixture: ComponentFixture<InicioAnalistaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InicioAnalistaComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InicioAnalistaComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
