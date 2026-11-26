import { Routes } from '@angular/router';
import { LoginComponent } from './auth/login/login.component';
import { InicioAnalistaComponent } from './forms/inicio-analista/inicio-analista.component';

export const routes: Routes = [
  // Ruta por defecto
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  //ruta de la creación de casos
  { path: 'inicio-analista', component: InicioAnalistaComponent },

  // Ruta del Login
  { path: 'login', component: LoginComponent },

  {
    path: 'ingresar-y-procesar-capacidad-de-pago',
    loadComponent: () =>
      import('./forms/ingresar-y-procesar-capacidad-de-pago/ingresar-y-procesar-capacidad-de-pago.component').then(
        (m) => m.IngresarYProcesarCapacidadDePagoComponent,
      ),
  },

  {
    path: 'revisar-y-aprobar',
    loadComponent: () =>
      import('./forms/revisar-y-aprobar/revisar-y-aprobar.component').then((m) => m.RevisarYAprobarComponent),
  },
];
