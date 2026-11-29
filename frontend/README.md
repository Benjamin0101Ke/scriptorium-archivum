# Interfaz de Scriptorium Archivum

La interfaz Angular permite consultar el catálogo, gestionar favoritos, enviar trabajos y acceder a los paneles según el rol de la cuenta. La API comprueba los permisos y guarda los cambios en PostgreSQL.

Las peticiones a la API utilizan `HttpClient`, registrado mediante `provideHttpClient(withXhr())`. El servicio `Api` convierte sus observables con `firstValueFrom` para conservar los métodos asíncronos que consumen los componentes. Gestiona JSON, archivos `FormData`, descargas PDF, cargas por partes y errores HTTP. Las cookies de sesión se envían al mismo origen mediante `/api`, tanto con el proxy local como en producción. El sondeo de cambios también utiliza `HttpClient`; los eventos del servidor mantienen su conexión `EventSource`.

## Iniciar con la API local

Se necesitan Node.js y npm. El CLI fijado en el archivo de bloqueo acepta Node `^22.22.3 || ^24.15.0 || >=26.0.0`; utilizá una versión compatible con soporte. El CLI se instala dentro del proyecto con `npm ci`, sin instalación global de Angular. La [instalación completa](../docs/INSTALACION-PASO-A-PASO.md) incluye Docker, PostgreSQL, SQL y la API.

Los servicios del backend deben estar activos. La [guía del backend](../backend/README.md) explica cómo iniciarlos.

Si se descargó el repositorio como ZIP, extraerlo por completo antes de continuar. No hace falta instalar Git para ejecutar esa copia. Abrir una terminal en la carpeta `frontend` de la ubicación extraída y ejecutar:

```powershell
npm.cmd ci
npm.cmd start -- --configuration integration --host localhost --port 4300
```

`npm ci` instala las dependencias indicadas en `package-lock.json`. `npm start` inicia Angular; la configuración `integration` utiliza la API real mediante el proxy de `proxy.conf.json`.

Abrir `http://localhost:4300/` y mantener abiertas las terminales de Angular y la API. Si cambia el puerto de la API, ajustar el destino del proxy y reiniciar Angular. El navegador llama a `/api` en el mismo origen y el proxy lo reenvía a `http://127.0.0.1:3000`; no hay que escribir el dominio público ni configurar CORS para este flujo local.

En PowerShell, si la ejecución de `npm.ps1` está bloqueada, usar `npm.cmd` en los mismos comandos.

Si aparece `ECONNREFUSED 127.0.0.1:3000`, Angular arrancó pero no puede conectar con la API. Mantener otra terminal con la API ejecutándose mediante el perfil `http` y comprobar `http://localhost:3000/api/carreras`.

## Probar desde el celular

Con Docker y la API activos en la laptop, detener Angular con Ctrl+C y ejecutar desde `frontend`:

```powershell
npm.cmd start -- --configuration integration --host 0.0.0.0 --port 4300
```

En el mismo Wi-Fi, abrir desde el celular la dirección `Network` del adaptador Wi-Fi que muestra Angular, por ejemplo `http://192.168.1.127:4300/`. Esa IP es un ejemplo: consultar la propia con `ipconfig`. `localhost` en el teléfono apunta al teléfono. Permitir Node.js en redes privadas si Windows lo solicita y mantener las dos terminales abiertas. La API sigue accesible a través del proxy; no cambiar `proxy.conf.json` para esta prueba.

El servidor de Angular es para desarrollo en una red de confianza. Consultar [acceso por red local y diagnóstico](../docs/ARRANQUE-CON-HERRAMIENTAS-INSTALADAS.md#7-abrir-desde-el-celular-en-el-mismo-wi-fi). El arranque actual genera el identificador de presencia con `crypto.getRandomValues`, compatible con HTTP por IP; una copia que aún llame a `crypto.randomUUID()` en `app.ts` debe actualizarse.

## Demostración sin backend

```powershell
npm.cmd start -- --configuration demo --host localhost --port 4302
```

Este modo utiliza datos locales del navegador. Permite recorrer la interfaz, pero no comprueba la conexión, los permisos ni la persistencia de la API.

Las cuentas incorporadas a ese modo son `biblioteca@demo.local` y `lector@demo.local`, con contraseña ficticia `demo1234`. Son distintas de las [cuentas de prueba de la API real local](../docs/CUENTAS-DE-PRUEBA.md). Registrar o editar en demostración no modifica PostgreSQL.

## Usar la aplicación

La [guía de uso por roles](../docs/USO-DEL-SISTEMA.md) explica perfil, favoritos, envíos, revisión docente, controles de Biblioteca, publicación, correcciones y administración. En una base nueva, el catálogo puede estar vacío hasta que una ficha cumpla los controles y sea publicada. El registro público no crea un administrador: utilizar la carga ficticia en una práctica vacía o configurar [el primer acceso administrativo](../docs/PRIMER-ACCESO.md).

## Pruebas y compilación

```powershell
npm.cmd test
npm.cmd run build
```

`npm test` ejecuta las pruebas incluidas en el proyecto. `npm run build` genera la compilación de producción, que desactiva la demostración y necesita acceso a la API.

La salida queda en `dist/frontend/browser`. Debe servirse por HTTP, con soporte para las rutas de Angular y para `/api`; abrir `index.html` a doble clic no reproduce esa configuración. No se modifica el backend por compilar la interfaz.

## Problemas de conexión

Comprobar primero `http://localhost:3000/api/carreras` y luego `http://localhost:4300/api/carreras`. Si la primera falla, revisar la API y PostgreSQL; si solo falla la segunda, revisar el proxy y reiniciar Angular. Un error 500 que menciona tablas retiradas puede indicar una API antigua conectada a la base actual. No recrear tablas para ocultar la incompatibilidad.

Ctrl+C detiene Angular. Para continuar otro día, iniciar PostgreSQL, la API y después `npm start` desde la misma copia. `npm ci` se utiliza al instalar dependencias o actualizar su archivo de bloqueo; no es necesario repetirlo para cada arranque.

El [README principal](../README.md) describe las funciones, los roles y la estructura del sistema. El [contrato de integración](../backend/integracion/CONSUMIR-API.txt) detalla las rutas y el uso de la sesión.
