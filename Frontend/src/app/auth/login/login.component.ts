import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);

  loginForm: FormGroup;
  snackBar: any;

  constructor() {
    this.loginForm = this.fb.group({
      usuario: ['', Validators.required],
      password: ['', Validators.required],
    });
  }
  iniciarSesion() {
    if (this.loginForm.invalid) return;

    const { usuario, password } = this.loginForm.value;

    this.authService.login(usuario, password).subscribe({
      next: (res) => {
        if (res.rol === 'ANALISTA') {
          void this.router.navigate(['/inicio-analista']);
        } else {
          void this.router.navigate(['/revisar-y-aprobar']);
        }
      },
      error: () => {
        this.snackBar.open('Usuario o contraseña incorrectos.', 'Cerrar', {
          duration: 3500,
          verticalPosition: 'top',
        });
      },
    });
  }
  /*
  onSubmit() {
    if (this.loginForm.valid) {
      const { usuario, password } = this.loginForm.value;

      if (usuario.toLowerCase() === 'analista' && password === '1') {
        this.authService.iniciarSesion('ANALISTA');
        void this.router.navigate(['/inicio-analista']);
      } else if (usuario.toLowerCase() === 'aprobador' && password === '1') {
        this.authService.iniciarSesion('APROBADOR');
        void this.router.navigate(['/revisar-y-aprobar']);
      } else {
        alert('Credenciales incorrectas');
      }
    } else {
      this.loginForm.markAllAsTouched();
    }
  }*/
}
