import { TestBed } from '@angular/core/testing';
import { Bizagi } from './bizagi';

describe('Bizagi', () => {
  let service: Bizagi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Bizagi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
