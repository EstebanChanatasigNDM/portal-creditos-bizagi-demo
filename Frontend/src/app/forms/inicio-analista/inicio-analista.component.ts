import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../services/auth.service';
import { CasoService } from '../../services/caso.service';

@Component({
  selector: 'app-inicio-analista',
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule, MatSnackBarModule],
  templateUrl: './inicio-analista.component.html',
  styleUrl: './inicio-analista.component.scss',
})
export class InicioAnalistaComponent {
  private router = inject(Router);
  private casoService = inject(CasoService);
  private snackBar = inject(MatSnackBar);
  authService = inject(AuthService);

  creando = signal(false);

  crearCaso() {
    if (this.creando()) return;
    this.creando.set(true);

    this.casoService.crearCaso().subscribe({
      next: (res) => {
        this.creando.set(false);
        this.snackBar.open(`Caso ${res.numeroCaso} creado correctamente.`, 'Cerrar', {
          duration: 4000,
          verticalPosition: 'top',
        });
        void this.router.navigate(['/ingresar-y-procesar-capacidad-de-pago'], {
          queryParams: { caso: res.numeroCaso },
        });
      },
      error: (err) => {
        this.creando.set(false);
        const msg = err?.error?.mensaje || 'No se pudo crear el caso en Bizagi.';
        this.snackBar.open(msg, 'Cerrar', {
          duration: 5000,
          verticalPosition: 'top',
        });
      },
    });
  }
  revisarCasos(): void {
    if (this.creando()) return;
    void this.router.navigate(['/ingresar-y-procesar-capacidad-de-pago'], {
      queryParams: { modo: 'revisar' },
    });
  }
}
