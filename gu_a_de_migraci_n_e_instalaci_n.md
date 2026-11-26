# Guía Paso a Paso: Migración e Instalación del Portal de Créditos (Bizagi)

Esta guía está diseñada para instalar, parametrizar y ejecutar el proyecto (**Backend en .NET 8** + **Frontend en Angular 22**) en una máquina Windows nueva que únicamente tiene instalado **Visual Studio**.

## Resumen de Tecnologías y Requisitos

| Componente | Tecnología | Versión exacta requerida |
| :--- | :--- | :--- |
| **Sistema Operativo** | Windows 10 / 11 | 64 bits |
| **Backend** | .NET SDK | **8.0.x** (`net8.0`) |
| **Frontend Runtime** | Node.js LTS | **v22.12+ o v24.x LTS** |
| **Gestor de paquetes** | npm | **12.2.2** |
| **CLI Frontend** | Angular CLI | **22.x** (`@angular/cli@22`) |
| **Repositorio GitHub** | Privado | `https://github.com/EstebanChanatasigNDM/portal-creditos-bizagi-demo.git` |

---

## FASE 0: Preparación Obligatoria de la Máquina Destino (Para TODOS los caminos)

Sin importar si usas **Git Clone**, **Download ZIP** o **Memoria Flash (USB)**, la máquina nueva **necesita estas herramientas base** antes de ejecutar el proyecto.

### Paso 0.1: Habilitar permisos de scripts en Windows

> **Dónde ejecutar:** Haz clic en el botón **Inicio de Windows**, escribe `PowerShell`, haz clic derecho sobre **Windows PowerShell** y elige **"Ejecutar como administrador"**.

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
```

* **¿Qué valida esto?** Evita que Windows bloquee los comandos `npm` y `ng` más adelante. No mostrará ningún mensaje si salió bien.

### Paso 0.2: Verificar o instalar el SDK de .NET 8.0

> **Dónde ejecutar:** En la misma ventana de **PowerShell como administrador**.

1. Consulta qué versiones de .NET instaló Visual Studio:
   ```powershell
   dotnet --list-sdks
   ```
2. **Validación:** Busca en la lista una línea que empiece por **`8.0.`** (por ejemplo `8.0.403`).
   * Si **SÍ aparece** `8.0.x`, continúa al Paso 0.3.
   * Si **NO aparece** (o el comando no se reconoce), instálalo ejecutando:
     ```powershell
     winget install Microsoft.DotNet.SDK.8
     ```

### Paso 0.3: Instalar Node.js LTS y Git

> **Dónde ejecutar:** En la misma ventana de **PowerShell como administrador**.

1. Instala **Node.js LTS** (obligatorio para los 3 caminos):
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
2. Instala **Git** (obligatorio si usarás el **Camino 1: Git Clone**, opcional para los otros dos):
   ```powershell
   winget install Git.Git
   ```
   *(Si `winget` te pide aceptar términos de origen, escribe `Y` y presiona Enter).*

### Paso 0.4: Refrescar variables de entorno y alinear npm + Angular CLI

> **MUY IMPORTANTE:** **Cierra** la ventana de PowerShell de administrador y abre una **nueva ventana normal de PowerShell** (Inicio → escribe `PowerShell` → clic normal).

Ejecuta estos comandos uno por uno:

```powershell
node -v
npm install -g npm@12.2.2
npm install -g @angular/cli@22
```

**Validación obligatoria antes de seguir:**
Ejecuta los siguientes comandos y confirma que todos respondan con un número de versión y **sin errores rojos**:

```powershell
dotnet --list-sdks
node -v
npm -v
ng version
```

* `dotnet --list-sdks` debe listar al menos una versión `8.0.x`.
* `node -v` debe mostrar `v22.x.x` o `v24.x.x`.
* `npm -v` debe mostrar `12.2.2`.
* `ng version` debe mostrar `Angular CLI: 22.x.x`.

---

## FASE 1: Elegir el Camino para Traer el Proyecto

Elige **solo UNO** de los tres caminos a continuación. Una vez que tengas la carpeta del proyecto lista, todos los caminos convergen en la **FASE 2**.

### CAMINO 1: Usar `git clone` desde la máquina destino (Recomendado)

Este es el método más limpio, rápido y seguro. Permite recibir o subir actualizaciones futuras en segundos.

#### Requisitos previos de este camino
* Haber instalado **Git** en el Paso 0.3.
* Tener acceso a la cuenta de GitHub **`EstebanChanatasigNDM`** (ya que el repositorio es privado).

#### Paso 1.1: Crear la carpeta donde vivirá el proyecto
> **Dónde ejecutar:** En una ventana normal de **PowerShell** o **CMD**.

```powershell
mkdir C:\Proyectos
cd C:\Proyectos
```
*(Recomendación: usar rutas cortas como `C:\Proyectos` evita errores de nombres de ruta largos en Windows).*

#### Paso 1.2: Clonar el repositorio
> **Dónde ejecutar:** En la misma terminal, ubicado dentro de `C:\Proyectos`.

```powershell
git clone https://github.com/EstebanChanatasigNDM/portal-creditos-bizagi-demo.git
```
* **Inicio de sesión:** Como el repositorio es **Privado**, Windows abrirá automáticamente una ventana emergente (*Git Credential Manager*). Haz clic en **Sign in with your browser**, inicia sesión en GitHub con `EstebanChanatasigNDM` y haz clic en **Authorize**.

#### Paso 1.3: (Opcional) Configurar tu identidad en Git
Si planeas hacer modificaciones y subir cambios (`git push`) desde esta nueva máquina, ejecuta una sola vez:

```powershell
git config --global user.name "Esteban Chanatasig"
git config --global user.email "tu-correo@ejemplo.com"
```

#### Validación del Camino 1
1. Ejecuta:
   ```powershell
   cd C:\Proyectos\portal-creditos-bizagi-demo
   dir
   ```
2. Debes ver las carpetas de tu **Backend** (.NET) y tu **Frontend** (Angular), además del archivo `.gitignore`.
3. **Continúa directamente a la FASE 2.**

---

### CAMINO 2: Usar `Download ZIP` desde GitHub

Ideal si **no quieres instalar ni configurar Git** en la máquina destino y solo necesitas correr o probar el sistema. *(Desventaja: si luego cambias código, no podrás hacer `git push` ni `git pull`).*

#### Requisitos previos de este camino
* Navegador web con sesión iniciada en GitHub (`EstebanChanatasigNDM`).
* **No requiere** tener Git instalado.

#### Paso 2.1: Descargar el archivo ZIP
1. Abre el navegador en la máquina destino y entra a:
   `https://github.com/EstebanChanatasigNDM/portal-creditos-bizagi-demo`
2. Haz clic en el botón verde **`<> Code`**.
3. En el menú desplegable, haz clic en **`Download ZIP`**.
4. Espera a que termine la descarga (se guardará normalmente en `Descargas\portal-creditos-bizagi-demo-main.zip`).

#### Paso 2.2: Descomprimir en una ruta corta y limpia
1. Abre el Explorador de archivos y crea la carpeta **`C:\Proyectos`**.
2. Copia el archivo `.zip` dentro de `C:\Proyectos` (o haz clic derecho sobre el `.zip` → **Extraer todo...**).
3. En la ruta de destino escribe: `C:\Proyectos` y presiona **Extraer**.
4. **Limpieza de carpeta doble:** GitHub suele crear una carpeta llamada `portal-creditos-bizagi-demo-main`. Entra a ella para confirmar que adentro estén directamente tu carpeta del Backend y tu carpeta del Frontend.
   * *(Opcional)* Renombra la carpeta a `portal-creditos-bizagi-demo` para que sea más corta.

#### Validación del Camino 2
1. Abre la carpeta extraída en el Explorador de archivos.
2. Verifica que:
   * Dentro del Backend exista el archivo `.csproj` y `.sln`.
   * Dentro del Frontend exista el archivo `package.json` y `angular.json`.
   * **No** existan carpetas `node_modules`, `bin` ni `obj` (es normal y correcto, se generarán limpias en las siguientes fases).
3. **Continúa directamente a la FASE 2.**

---

### CAMINO 3: Pasar el proyecto por Memoria Flash (USB)

Este camino es el que más errores suele generar si se copian carpetas compiladas de la máquina anterior. Sigue estas instrucciones al pie de la letra para evitar problemas.

#### Paso 3.1: Preparación EN LA MÁQUINA ORIGEN (Antes de copiar a la USB)
> **¡NO copies el proyecto directo con `node_modules` adentro!** Esa carpeta tiene más de 40,000 archivos pequeños, puede tardar 30+ minutos en copiarse a una USB y suele corromperse o fallar por rutas largas.

1. En la **máquina origen**, haz una copia temporal del proyecto o comprime el proyecto en un `.zip`, **excluyendo** estas carpetas:
   * Del **Frontend**: NO copies `node_modules/` ni `.angular/` ni `dist/`.
   * Del **Backend**: NO copies `bin/`, `obj/` ni `.vs/`.
2. **SÍ debes incluir obligatoriamente:**
   * Todo el código fuente (`src/`, `Controllers/`, `Services/`, `Models/`, etc.).
   * `package.json` y `package-lock.json` (Frontend).
   * El archivo `.csproj`, `.sln`, `appsettings.json` y `appsettings.Development.json` (Backend).
3. Copia esa carpeta limpia (o el `.zip`) a tu **Memoria Flash (USB)**.
4. Usa **"Quitar hardware de forma segura"** antes de desconectar la USB.

#### Paso 3.2: Copia EN LA MÁQUINA DESTINO
1. Conecta la USB en la nueva PC.
2. Copia el contenido de la USB hacia una ruta corta en el disco local, por ejemplo: **`C:\Proyectos\portal-creditos-bizagi-demo`**.
   * **Nunca ejecutes el proyecto directamente desde la letra de la USB (ej. `E:\`)**, ya que será extremadamente lento y fallará al crear enlaces simbólicos de `npm`.
3. Si lo pasaste en `.zip`, extráelo dentro de `C:\Proyectos\portal-creditos-bizagi-demo`.

#### Paso 3.3: ¿Qué pasa si YA copiaste `node_modules`, `bin` y `obj` en la USB?
Si ya trajiste esas carpetas pegadas desde la otra máquina, **bórralas antes de compilar** para evitar errores de permisos o caché corrupta.

> **Dónde ejecutar:** Abre **PowerShell** en `C:\Proyectos\portal-creditos-bizagi-demo` y ejecuta:

```powershell
# Borrar compilados viejos del Backend
Get-ChildItem -Recurse -Directory -Include bin,obj | Remove-Item -Recurse -Force

# Borrar dependencias viejas del Frontend
Get-ChildItem -Recurse -Directory -Include node_modules,.angular | Remove-Item -Recurse -Force
```

#### Validación del Camino 3
1. Verifica que tu proyecto esté en el disco duro local (`C:\Proyectos\...`), **no** en la USB.
2. Verifica que estén presentes `package.json`, `.csproj` y `appsettings.json`.
3. **Continúa directamente a la FASE 2.**

---

## FASE 2: Parametrización de Puertos, URLs y Credenciales (Qué validar y en qué ruta)

Antes de encender el sistema, debes verificar que los **3 puntos de conexión** (Frontend Angular, Backend .NET y Servidor Bizagi) coincidan exactamente en sus puertos y direcciones.

```text
[ Navegador / Frontend Angular ] ──(Puerto Backend)──► [ Backend API .NET 8 ] ──(URL + Puerto Bizagi)──► [ Servidor Bizagi ]
    http://localhost:4200                               https://localhost:XXXX                             http(s)://servidor:puerto/Proyecto
```

### Tabla Maestra de Archivos a Revisar

| Qué se parametriza | Archivo y Ruta exacta | Qué campo revisar / actualizar | Debe coincidir con... |
| :--- | :--- | :--- | :--- |
| **Conexión a Bizagi** | `Backend/appsettings.json` y `Backend/appsettings.Development.json` | URL base del servidor Bizagi (IP/Host + puerto + nombre de proyecto), `ClientId`, `ClientSecret` y credenciales OAuth | El servidor Bizagi accesible desde la nueva máquina |
| **Puertos del Backend** | `Backend/Properties/launchSettings.json` | `"applicationUrl"` en los perfiles `https` y `http` (ej. `https://localhost:7XXX;http://localhost:5XXX`) | La variable `apiUrl` de los servicios en Angular |
| **Permisos CORS (Backend)** | `Backend/Program.cs` | `WithOrigins("http://localhost:4200")` dentro de `AddCors(...)` | La URL y puerto exacto donde abre Angular (`4200`) |
| **URL del API en Frontend** | `frontend/src/app/services/caso.service.ts` y `frontend/src/app/services/catalogos.service.ts` *(o `src/environments/`)* | `private apiUrl = 'https://localhost:XXXX/api/...'` | El puerto `https` o `http` configurado en `launchSettings.json` |
| **Puerto del Frontend** | `frontend/angular.json` *(por defecto `4200`)* | Opcional en `serve -> options -> port` (si no existe, siempre usa `4200`) | El origen permitido en CORS de `Backend/Program.cs` |

---

### Paso 2.1: Validar y actualizar `appsettings.json` y `appsettings.Development.json` (Backend)

1. Abre los archivos en la raíz del proyecto Backend:
   * `Backend\appsettings.json`
   * `Backend\appsettings.Development.json` *(si existe, este sobrescribe los valores de `appsettings.json` al correr en modo desarrollo).*
2. Verifica estos parámetros de Bizagi:
   * **URL del Servidor y Puerto de Bizagi:** Confirma si la máquina nueva apunta a un Bizagi local (`http://localhost:<puerto>/<ProyectoBizagi>`) o a un servidor de red (`http://<IP_O_SERVIDOR>:<puerto>/<ProyectoBizagi>`). Si el servidor o puerto cambió en la nueva máquina, actualízalo aquí.
   * **Credenciales OAuth:** Revisa que `ClientId` y `ClientSecret` (o usuario/clave según tu sección de configuración) estén completos y sin espacios extra.
   * **Otros parámetros:** Verifica cualquier sección adicional que hayas parametrizado (ej. `Jwt`, `AllowedHosts` o rutas de endpoints de Bizagi).
3. **Cómo validar conectividad hacia Bizagi desde la nueva PC:**
   > **Dónde ejecutar:** Abre **PowerShell** y reemplaza `<SERVIDOR_BIZAGI>` y `<PUERTO_BIZAGI>` por los valores de tu `appsettings.json`:
   ```powershell
   Test-NetConnection -ComputerName <SERVIDOR_BIZAGI> -Port <PUERTO_BIZAGI>
   ```
   * **Resultado esperado:** Debe decir **`TcpTestSucceeded : True`**. Si dice `False`, la máquina nueva no tiene alcance de red/VPN hacia Bizagi o el puerto de Bizagi es incorrecto.

---

### Paso 2.2: Validar el puerto en el que levanta el Backend (`launchSettings.json`)

1. Abre el archivo:
   * `Backend\Properties\launchSettings.json`
2. Busca la propiedad `"applicationUrl"` en el perfil con el que ejecutas el proyecto (normalmente `"https"` o el nombre de tu proyecto):
   ```json
   "https": {
     "commandName": "Project",
     "dotnetRunMessages": true,
     "launchBrowser": true,
     "launchUrl": "swagger",
     "applicationUrl": "https://localhost:7XXX;http://localhost:5XXX",
     "environmentVariables": {
       "ASPNETCORE_ENVIRONMENT": "Development"
     }
   }
   ```
3. **Anota los puertos `7XXX` (HTTPS) y `5XXX` (HTTP).**
4. **Cómo validar que ese puerto no esté ocupado por otro programa en la PC nueva:**
   > **Dónde ejecutar:** En **PowerShell** (reemplaza `7XXX` por tu puerto real):
   ```powershell
   netstat -ano | findstr :7XXX
   ```
   * **Resultado esperado:** Si **no devuelve nada**, el puerto está libre y listo para usarse. Si devuelve líneas con `LISTENING`, otro programa está usando ese puerto; puedes cambiar `7XXX` por otro puerto libre (ej. `7199`) en `launchSettings.json` y actualizarlo también en Angular (Paso 2.4).

---

### Paso 2.3: Validar CORS en el Backend (`Program.cs`)

1. Abre el archivo:
   * `Backend\Program.cs`
2. Busca la configuración de `AddCors` y verifica que incluya la URL exacta del Frontend:
   ```csharp
   policy.WithOrigins("http://localhost:4200")
         .AllowAnyHeader()
         .AllowAnyMethod();
   ```
   * **Validación:** Si vas a correr Angular en otro puerto (por ejemplo `4300`), debes agregar `"http://localhost:4300"` aquí; de lo contrario, el navegador bloqueará todas las peticiones.

---

### Paso 2.4: Validar la URL del Backend dentro del Frontend (Angular)

1. Abre los servicios en el proyecto Angular:
   * `frontend\src\app\services\caso.service.ts`
   * `frontend\src\app\services\catalogos.service.ts`
   *(Si centralizaste la URL en `src\environments\environment.ts`, revisa ese archivo).*
2. Verifica la propiedad `apiUrl`:
   ```typescript
   private apiUrl = 'https://localhost:7XXX/api/casos';
   ```
3. **Validación crítica:**
   * El protocolo (`https://` o `http://`) y el número de puerto (`7XXX`) deben ser **idénticos** a los que viste en `Backend\Properties\launchSettings.json` (Paso 2.2).
4. **Validar que el puerto `4200` de Angular esté libre:**
   > **Dónde ejecutar:** En **PowerShell**:
   ```powershell
   netstat -ano | findstr :4200
   ```
   * Si no muestra nada, el puerto `4200` está libre.

---

## FASE 3: Levantar el Backend (.NET 8)

> **Dónde ejecutar:** Abre una ventana de **PowerShell** (o **CMD**) y navega hasta la carpeta donde está el archivo `.csproj` del Backend.
> *Tip rápido:* En el Explorador de archivos, entra a la carpeta del Backend, haz clic en la barra de direcciones superior, escribe `powershell` y presiona **Enter**.

### Paso 3.1: Confiar en el certificado HTTPS local

Ejecuta una sola vez en la máquina nueva:

```powershell
dotnet dev-certs https --trust
```

* **Validación:** Aparecerá una ventana de advertencia de seguridad de Windows preguntando si deseas instalar el certificado. Haz clic en **Sí**.

### Paso 3.2: Restaurar paquetes NuGet y compilar

```powershell
dotnet restore
dotnet build
```

* **Validación:** Al final debe aparecer **`Compilación correcta. 0 errores`**. Los paquetes `Swashbuckle.AspNetCore 6.6.2`, `JwtBearer 8.0.11` y `System.IdentityModel.Tokens.Jwt 8.23.0` se descargarán solos.

### Paso 3.3: Ejecutar el Backend

```powershell
dotnet run
```

*(También puedes abrir el archivo `.sln` en **Visual Studio** y presionar la tecla **F5**).*

* **Validación:**
  1. La consola mostrará: `Now listening on: https://localhost:XXXX` (confirma que ese puerto `XXXX` coincida con el que revisaste en la Fase 2).
  2. Abre el navegador y entra a `https://localhost:XXXX/swagger` para comprobar que el API responde correctamente.
* **Deja esta ventana abierta** mientras uses la aplicación.

---

## FASE 4: Levantar el Frontend (Angular 22)

> **Dónde ejecutar:** Abre una **SEGUNDA ventana de PowerShell** (no cierres la del Backend) y entra a la carpeta del Frontend (donde está `package.json` y `angular.json`).
> *Tip rápido:* En el Explorador de archivos, entra a la carpeta `frontend`, haz clic en la barra de direcciones superior, escribe `powershell` y presiona **Enter**.

### Paso 4.1: Instalar todas las dependencias de Node/Angular

* **Opción A (Si tienes `package-lock.json`, recomendado):**
  ```powershell
  npm ci
  ```
* **Opción B (Si NO tienes `package-lock.json` o la Opción A te da error de `ERESOLVE`):**
  ```powershell
  npm install --legacy-peer-deps
  ```

* **Validación:** Aparecerá la carpeta `node_modules` y el mensaje `added XXX packages`.

### Paso 4.2: Arrancar el servidor de Angular

```powershell
ng serve -o
```
*(Si el puerto `4200` estuviera ocupado por otro servicio y actualizaste CORS en `Program.cs`, puedes arrancar en otro puerto con `ng serve --port 4300 -o`).*

* **Validación final:**
  1. La consola dirá **`Application bundle generation complete`** y **`Local: http://localhost:4200/`**.
  2. Se abrirá el navegador mostrando el **Portal de Créditos**.
  3. Presiona **F12 → pestaña Network (Red)**, recarga la página y verifica que las peticiones hacia `https://localhost:XXXX/api/...` devuelvan código **200 OK** (sin errores rojos de CORS ni conexión rechazada).

---

## FASE 5: Solución de Errores Comunes (Mensajes Exactos y Corrección)

Si aparece alguno de estos mensajes durante la instalación o ejecución, aplica la solución correspondiente:

### 1. Error de permisos de PowerShell al usar `npm` o `ng`
* **Mensaje:**
  > `ng : No se puede cargar el archivo ...\ng.ps1 porque la ejecución de scripts está deshabilitada en este sistema. (PSSecurityException)`
* **Causa:** Política de seguridad por defecto de Windows en una máquina nueva.
* **Corrección:** Abre **PowerShell como Administrador** y ejecuta:
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
  ```
  Cierra y vuelve a abrir tu terminal normal.

### 2. Error de dependencias cruzadas de PrimeNG al hacer `npm install`
* **Mensaje:**
  > `npm error code ERESOLVE`
  > `npm error ERESOLVE unable to resolve dependency tree` (conflicto entre `primeng@^22.1.5` y `@primeng/themes@^21.0.4`).
* **Causa:** `npm@12` es estricto con versiones de `peerDependencies`.
* **Corrección:** Ejecuta la instalación agregando la bandera de compatibilidad:
  ```powershell
  npm install --legacy-peer-deps
  ```

### 3. Error de ruta demasiado larga al copiar desde la Memoria Flash (USB)
* **Mensaje:**
  > `Los nombres de archivo de origen son más largos de lo que admite el sistema de archivos` / `PathTooLongException` / `ENAMETOOLONG`
* **Causa:** Intentaste copiar la carpeta `node_modules` en la USB o pusiste el proyecto dentro de una ruta muy profunda (ej. `C:\Users\NombreLargo\OneDrive\Documentos\Proyectos\...`).
* **Corrección:**
  1. **NO** copies `node_modules` en la USB; borra esa carpeta antes de copiar.
  2. Mueve el proyecto a una ruta corta en el disco C: **`C:\Proyectos\portal-creditos`**.
  3. Regenera las dependencias ejecutando `npm install --legacy-peer-deps` en la máquina destino.

### 4. Error de comandos de PowerShell ejecutados en CMD
* **Mensaje:**
  > `"Remove-Item" no se reconoce como un comando interno o externo, programa o archivo por lotes ejecutable.`
* **Causa:** Estás usando **Símbolo del sistema (CMD)** en lugar de **PowerShell**.
* **Corrección:** Escribe `powershell` dentro de esa misma ventana y presiona Enter, o abre **Windows PowerShell** desde el menú Inicio.

### 5. Falta el SDK de .NET 8 en Visual Studio
* **Mensaje:**
  > `NETSDK1045: The current .NET SDK does not support targeting .NET 8.0.`
  > o `The framework 'Microsoft.NETCore.App', version '8.0.0' was not found.`
* **Causa:** Visual Studio en la máquina nueva no tiene instalado el SDK de .NET 8 (puede tener otra versión o ninguna carga web).
* **Corrección:** En **PowerShell como Administrador**, instala el SDK exacto y reinicia la consola:
  ```powershell
  winget install Microsoft.DotNet.SDK.8
  ```

### 6. Error de certificado SSL al llamar desde Angular al Backend
* **Mensaje en el navegador (F12 → Console):**
  > `net::ERR_CERT_AUTHORITY_INVALID` o `Http failure response for https://localhost:XXXX/...: 0 Unknown Error`
* **Causa:** El navegador de la máquina nueva no confía todavía en el certificado HTTPS de desarrollo de .NET.
* **Corrección:**
  1. Detén el backend (`Ctrl + C`) y ejecuta:
     ```powershell
     dotnet dev-certs https --clean
     dotnet dev-certs https --trust
     ```
  2. Acepta el cuadro de seguridad de Windows, vuelve a levantar `dotnet run` y recarga el navegador.

### 7. Error de conexión rechazada o CORS entre Frontend y Backend
* **Mensaje en el navegador (F12 → Console):**
  > `net::ERR_CONNECTION_REFUSED` o `Access to XMLHttpRequest at 'https://localhost:XXXX' from origin 'http://localhost:4200' has been blocked by CORS policy`
* **Causa:** El Backend está apagado, levantó en un puerto distinto al configurado en Angular, o CORS en `Program.cs` no incluye `http://localhost:4200`.
* **Corrección:**
  1. Confirma que la consola del Backend (`dotnet run`) esté abierta y sin errores.
  2. Revisa la **FASE 2 (Pasos 2.2, 2.3 y 2.4)** y compara el puerto `https://localhost:XXXX` de `launchSettings.json` contra `apiUrl` en `caso.service.ts` y `catalogos.service.ts`.

### 8. Puerto ya en uso al levantar el Backend o Frontend
* **Mensaje:**
  > `System.IO.IOException: Failed to bind to address https://127.0.0.1:XXXX: address already in use`
  > o `Port 4200 is already in use.`
* **Causa:** Otra aplicación (u otra terminal olvidada) ya está ocupando ese puerto.
* **Corrección:**
  1. Busca qué proceso ocupa el puerto en PowerShell: `netstat -ano | findstr :XXXX` (el último número es el `PID`).
  2. Ciérralo o cambia el puerto en `launchSettings.json` (y en `apiUrl` de Angular) si es el Backend, o usa `ng serve --port 4300` (y agrégalo a CORS en `Program.cs`) si es el Frontend.

### 9. Error al clonar repositorio privado en GitHub
* **Mensaje:**
  > `remote: Repository not found. fatal: repository 'https://github.com/...' not found`
* **Causa:** La URL tiene un error tipográfico o iniciaste sesión en el navegador con una cuenta de GitHub distinta a `EstebanChanatasigNDM`.
* **Corrección:**
  1. Verifica que la URL sea exactamente: `https://github.com/EstebanChanatasigNDM/portal-creditos-bizagi-demo.git`.
  2. En el navegador predeterminado de la máquina, cierra sesión en GitHub e inicia sesión con **`EstebanChanatasigNDM`**.
  3. Vuelve a ejecutar `git clone`.

### 10. Error `EPERM` o archivos corruptos al compilar algo traído por Flash (USB)
* **Mensaje:**
  > `EPERM: operation not permitted, unlink '...'` o `Cannot find module '@angular/build'`
* **Causa:** Se copiaron archivos binarios de `node_modules` desde otra máquina con distintos permisos de usuario o arquitectura.
* **Corrección:** Cierra Visual Studio / VS Code, borra completamente la carpeta `node_modules` y `.angular` del Frontend, y vuelve a instalar limpio:
  ```powershell
  Remove-Item -Recurse -Force node_modules, .angular -ErrorAction SilentlyContinue
  npm cache clean --force
  npm install --legacy-peer-deps
  ```

### 11. Error 500 o Timeout al consultar casos o catálogos de Bizagi
* **Mensaje:**
  > `HttpRequestException: No such host is known` / `Error al conectar con Bizagi` / `401 Unauthorized`
* **Causa:** Falta el archivo `appsettings.Development.json` (si no se subió al repo), las credenciales/URL de Bizagi no coinciden o la máquina nueva no tiene acceso a la red corporativa/VPN donde está alojado Bizagi.
* **Corrección:**
  1. Revisa la **FASE 2 (Paso 2.1)** para validar `appsettings.json` y `appsettings.Development.json`.
  2. Ejecuta `Test-NetConnection -ComputerName <SERVIDOR_BIZAGI> -Port <PUERTO_BIZAGI>` en PowerShell para confirmar que la máquina nueva llega a Bizagi.