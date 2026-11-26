import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RevisarYAprobarComponent } from './revisar-y-aprobar.component';

describe('RevisarYAprobar', () => {
  let component: RevisarYAprobarComponent;
  let fixture: ComponentFixture<RevisarYAprobarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RevisarYAprobarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RevisarYAprobarComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
