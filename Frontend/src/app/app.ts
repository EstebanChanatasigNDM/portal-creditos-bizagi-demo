import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private router = inject(Router);

  get mostrarNavbar(): boolean {
    const rutaActual = this.router.url.split('?')[0];
    // Si tu login está en la ruta raíz '', cambia '/login' por '/'
    return rutaActual !== '/login';
  }
}