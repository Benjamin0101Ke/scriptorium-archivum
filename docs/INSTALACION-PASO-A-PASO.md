# Instalar y abrir Scriptorium Archivum en Windows

La instalación se ejecuta en localhost. Docker Compose inicia PostgreSQL 17 y pgAdmin. La API ASP.NET Core se ejecuta desde Visual Studio o con `dotnet run`. Angular se inicia por separado y consume la API mediante HttpClient y un proxy local.

Si las herramientas ya están instaladas, se puede seguir directamente [el arranque con Docker Desktop, .NET 10 y Node.js instalados](ARRANQUE-CON-HERRAMIENTAS-INSTALADAS.md), que reúne los comandos desde la preparación del `.env` hasta abrir Angular.

## 1. Herramientas y espacio de práctica

Instalar [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/), el [SDK de .NET 10](https://dotnet.microsoft.com/download/dotnet/10.0) y [Node.js](https://nodejs.org/en/download). El runtime de .NET por sí solo no permite compilar. Visual Studio o VS Code son opcionales: también se puede usar la terminal. **Git no es obligatorio si se descarga el proyecto como ZIP**. Instalar [Git](https://git-scm.com/downloads/win) únicamente si se utilizarán sus comandos para clonar, actualizar o publicar código.

El Angular CLI fijado en el archivo de bloqueo acepta Node `^22.22.3 || ^24.15.0 || >=26.0.0`; elegí una versión compatible con soporte. `npm ci` instala el CLI del proyecto: no se necesita instalar Angular globalmente.

Un usuario nuevo de Windows puede conservar acceso a programas instalados para todos los usuarios; no equivale a un Windows limpio. Para practicar el proyecto desde cero se puede utilizar otra carpeta, otro nombre de proyecto Compose, volúmenes nuevos y puertos libres. Una máquina virtual permite probar también una instalación limpia de herramientas, pero Docker Desktop dentro de una VM tiene [requisitos adicionales](https://docs.docker.com/desktop/setup/vm-vdi/).

### Preparar WSL 2 y resolver el error de instalación de Docker

Si el instalador muestra **Installation failed** porque falta **Virtual Machine Platform** (Plataforma de máquina virtual), la característica de Windows todavía no está habilitada. Una instalación de Docker solo para el usuario no puede habilitarla sin permisos de administrador.

1. Cerrar el instalador de Docker Desktop.
2. Buscar **PowerShell** en Inicio, pulsar el botón derecho y elegir **Ejecutar como administrador**. Aceptar la solicitud de Windows o utilizar una cuenta administradora.
3. Ejecutar este comando desde cualquier carpeta y esperar a que termine:

   ```powershell
   wsl --install --no-distribution
   ```

4. Guardar el trabajo y **reiniciar Windows** para aplicar las características.
5. Volver a ejecutar el instalador de Docker Desktop. Al terminar, abrir Docker y utilizar el motor de contenedores Linux con WSL 2.

`--no-distribution` instala WSL sin agregar una distribución como Ubuntu; Docker administra su propio entorno. Consultar los [comandos oficiales de WSL](https://learn.microsoft.com/en-us/windows/wsl/basic-commands) y los [requisitos de Docker para Windows](https://docs.docker.com/desktop/setup/install/windows-install/).

Si Docker solicita actualizar WSL, ejecutar `wsl --update` en PowerShell como administrador y volver a abrir Docker. Si informa que la virtualización está deshabilitada, comprobar **Administrador de tareas → Rendimiento → CPU → Virtualización**; si aparece deshabilitada, habilitarla en BIOS/UEFI siguiendo las instrucciones del fabricante de la laptop.

### Comprobar las herramientas

Abrir Docker Desktop y comprobar en PowerShell:

```powershell
docker version
docker compose version
dotnet --list-sdks
node --version
npm.cmd --version
```

Docker debe mostrar Client y Server, y .NET debe listar un SDK 10. Si el motor todavía está iniciando, esperar antes de continuar.

## 2. Obtener el proyecto y preparar el archivo privado

### Opción A: descargar ZIP, sin Git

1. Abrir [el repositorio en GitHub](https://github.com/Benjamin0101Ke/scriptorium-archivum) y seleccionar la rama `main`.
2. Pulsar **Code → Download ZIP** y extraer todo su contenido. No ejecutar los comandos dentro del archivo comprimido.
3. Abrir la carpeta extraída, normalmente `scriptorium-archivum-main`, y después su carpeta `backend`. Abrir PowerShell en esa carpeta, o entrar utilizando su ruta real. Por ejemplo, si se extrajo directamente en Descargas:

```powershell
Set-Location "C:\Users\benja\Downloads\scriptorium-archivum-main\backend"
```

Cambiar el usuario y la ubicación del ejemplo según dónde se haya extraído. No hace falta ejecutar `git clone` ni instalar Git para esta opción.

### Opción B: clonar con Git, opcional

Con Git instalado, abrir PowerShell en la carpeta donde se desea guardar el proyecto:

```powershell
git --version
git clone --branch main https://github.com/Benjamin0101Ke/scriptorium-archivum.git
Set-Location scriptorium-archivum/backend
```

### Preparar la configuración, para ambas opciones

Desde la carpeta `backend` obtenida con cualquiera de las dos opciones:

```powershell
if (!(Test-Path -LiteralPath '.env')) {
    Copy-Item -LiteralPath '.env.example' -Destination '.env'
}
notepad .env
```

Completar `POSTGRES_PASSWORD`, `PGADMIN_DEFAULT_PASSWORD` y el correo de acceso de pgAdmin. Conservar los puertos de ejemplo si están disponibles. Para enviar correos, completar los campos SMTP y activar `SMTP_HABILITADO=true`; con `false` la API inicia sin enviar mensajes. La recuperación por correo necesita SMTP habilitado.

El `.env` real se conserva en la computadora. No se publica ni se sustituye por la plantilla en una instalación que ya funciona. Cambiar allí la contraseña de PostgreSQL no cambia automáticamente la contraseña de una base ya creada.

Si ya existe una instalación, conservar su carpeta, nombre de proyecto Compose, volúmenes y carpeta de documentos. No crear otra instalación para actualizar la existente.

## 3. Iniciar PostgreSQL y pgAdmin

Desde `backend`:

```powershell
docker compose -f docker-compose.yml -p scriptorium-archivum up -d postgres pgadmin
docker compose -f docker-compose.yml -p scriptorium-archivum ps
docker compose -f docker-compose.yml -p scriptorium-archivum exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d scriptorium_archivum
```

El resultado de `pg_isready` debe indicar que acepta conexiones. El nombre `scriptorium-archivum` identifica esta instalación; si la existente utiliza otro nombre, conservarlo en todos los comandos.

Los 26 SQL de `backend/sql-init` se ejecutan en orden de nombre al inicializar un volumen vacío. No se cargan manualmente de nuevo después. Para crear un contenedor sin esa automatización y cargar los 26 archivos uno por uno, seguí [PostgreSQL y todos los SQL](POSTGRES-Y-SQL.md). Elegí un método por base. El esquema activo final tiene 30 tablas, 224 columnas, 55 claves foráneas y una vista. Una base con datos requiere respaldo y aplicar únicamente los SQL pendientes; reiniciar Docker no los vuelve a ejecutar. Consultar [la guía del backend](../backend/README.md).

## 4. Abrir PostgreSQL en pgAdmin

Abrir `http://localhost:5052` e ingresar con `PGADMIN_DEFAULT_EMAIL` y `PGADMIN_DEFAULT_PASSWORD`. Registrar un servidor con estos datos:

| Campo | Valor |
| --- | --- |
| Nombre | Scriptorium |
| Host | `postgres` |
| Puerto | `5432` |
| Base de mantenimiento | `scriptorium_archivum` |
| Usuario | `postgres` |
| Contraseña | El valor privado de `POSTGRES_PASSWORD` |

pgAdmin comparte la red de Compose con PostgreSQL, por eso usa `postgres:5432`. La API y los clientes ejecutados directamente en Windows usan `localhost:5433` con los valores de ejemplo. pgAdmin y PostgreSQL tienen credenciales independientes: cada acceso utiliza su variable correspondiente, aunque en una práctica local se haya elegido el mismo texto para ambas contraseñas.

## 5. Configurar e iniciar la API

Desde `backend`, entrar en la carpeta del proyecto y registrar las rutas privadas:

```powershell
Set-Location .\APIScriptoriumArchivum
$archivoEntorno = (Resolve-Path -LiteralPath '..\.env').Path
$carpetaDocumentos = [IO.Path]::GetFullPath((Join-Path (Get-Location).Path '..\storage\trabajos'))
New-Item -ItemType Directory -Path $carpetaDocumentos -Force | Out-Null
dotnet user-secrets set "ArchivoEntorno" "$archivoEntorno"
dotnet user-secrets set "Storage:Ruta" "$carpetaDocumentos"
dotnet restore
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron restaurar los paquetes .NET' }
dotnet build --no-restore
if ($LASTEXITCODE -ne 0) { throw 'La API no compila' }
dotnet run --no-build --launch-profile http
```

También se puede abrir `backend/APIScriptoriumArchivum.slnx` en Visual Studio y ejecutar el perfil `http` después de configurar esas rutas. Utilizar una sola forma de inicio a la vez.

La API escucha en `http://localhost:3000`. Comprobar `http://localhost:3000/api/carreras`. La raíz `/` puede responder 404 porque no tiene una página definida.

`Program.cs` llama a `EntornoPrivado.Cargar`. Este lector completa la cadena `ConnectionStrings:Scriptorium` de `appsettings.json` con la contraseña y el puerto del archivo privado. Npgsql y Entity Framework utilizan esa cadena para conectarse a PostgreSQL. Compose inicia la base, pero no realiza la conexión de C# por la API.

## 6. Iniciar Angular

Abrir otra terminal en la carpeta `frontend` del repositorio:

```powershell
npm.cmd ci
npm.cmd start -- --configuration integration --host localhost --port 4300
```

Abrir `http://localhost:4300` y mantener ambas terminales abiertas. `127.0.0.1` es la dirección local de la misma computadora. El proxy de `frontend/proxy.conf.json` reenvía `/api` hacia la API del puerto 3000. Si cambia ese puerto, ajustar el proxy y reiniciar Angular.

La configuración `integration` usa la API real. El modo `demo` utiliza datos simulados y no sirve para comprobar PostgreSQL. No se necesita Live Server para iniciar Angular.

Para abrir desde un celular en el mismo Wi-Fi, seguir [el apartado de acceso por red local](ARRANQUE-CON-HERRAMIENTAS-INSTALADAS.md#7-abrir-desde-el-celular-en-el-mismo-wi-fi). Requiere iniciar Angular con `--host 0.0.0.0` y utilizar la IPv4 de la laptop, no `localhost` en el teléfono.

## 7. Cuentas para practicar y primer acceso

Para una base recién instalada sin usuarios ni trabajos, seguí la [carga opcional de seis cuentas ficticias](CUENTAS-DE-PRUEBA.md). Incluye contraseñas sencillas como `super123`, `admin123` y `docente123`. El script guarda hashes y se niega a cargar sobre cuentas o trabajos existentes. No se ejecuta automáticamente con los SQL del esquema.

Si preferís registrar tus propios usuarios desde la aplicación, el registro crea Lector o Estudiante, según la carrera. Para administrar esa instalación sin la carga ficticia, configurá [el primer Superadministrador](PRIMER-ACCESO.md). La aplicación no trae una contraseña administrativa universal.

La [guía de uso por roles](USO-DEL-SISTEMA.md) explica el recorrido completo desde el envío hasta la publicación, además de perfil, favoritos, revisiones, correcciones, revocación y administración.

## 8. Comprobar datos y archivos

1. Consultar las carreras y el catálogo. El catálogo puede estar vacío hasta que Biblioteca publique una ficha válida.
2. Registrar una cuenta de prueba desde la aplicación. Actualizar `usuarios` en pgAdmin y comprobar su registro.
3. Cerrar sesión y volver a ingresar. Revisar el perfil y seleccionar una carrera para utilizar el flujo de envíos.
4. Probar los permisos con cuentas autorizadas para cada rol. Biblioteca comprueba los controles antes de publicar; la revisión docente no publica automáticamente.

Las contraseñas se conservan como hash. Los PDF y anexos se guardan en la carpeta indicada por `Storage:Ruta`; PostgreSQL conserva sus referencias. Las fotos de perfil se guardan en `usuarios.foto_perfil`. Respaldar la base y los documentos conjuntamente según [el procedimiento de respaldo](../backend/pruebas/RESPALDO.txt).

El archivo `backend/datos-prueba.sql` es opcional y solo corresponde a una base aislada sin datos reales. No debe cargarse automáticamente al instalar ni utilizarse para sustituir registros existentes. La [colección de Postman](../backend/pruebas/Scriptorium.postman_collection.json) permite consultar el contrato desde un cliente HTTP.

## 9. Detener, continuar y actualizar

Detener Angular con Ctrl+C y la API desde Visual Studio o con Ctrl+C en su terminal. Desde `backend`, detener o iniciar únicamente los contenedores:

```powershell
docker compose -f docker-compose.yml -p scriptorium-archivum stop
docker compose -f docker-compose.yml -p scriptorium-archivum start
```

Volver a iniciar la API y Angular por separado. Docker de Windows y Docker de Debian son instalaciones independientes: no sincronizan sus bases por compartir el mismo código.

Antes de actualizar la copia, detener las escrituras, guardar los cambios propios y respaldar la base y los documentos. Conservar el `.env` privado, las rutas configuradas, el nombre del proyecto Compose y sus volúmenes.

Si se descargó por ZIP, descargar y extraer el ZIP nuevo en otra carpeta para comparar los archivos. Incorporar los cambios de código en la instalación existente conservando los cambios propios necesarios; no sustituir el `.env`, borrar `storage/trabajos` ni iniciar otra base como si fuera una instalación nueva. Los comandos `git pull` no se utilizan en una descarga ZIP.

Si se clonó con Git, revisar `git status`. Si no hay conflictos ni una historia divergente, `git pull --ff-only origin main` incorpora el código actual. Si falla, resolver la situación sin descartar trabajo.

En ambos casos, instalar dependencias cuando cambien los archivos de paquetes y comprobar las actualizaciones SQL necesarias; un reinicio no las aplica. No utilizar `down -v` sobre una instalación que se desea conservar: elimina sus volúmenes.

El repositorio comparte código, estructura SQL y ejemplos de configuración. Los `.env` reales, credenciales, documentos de usuarios, respaldos y materiales personales de estudio permanecen fuera del repositorio.

## Diagnóstico de arranque

| Síntoma | Comprobación |
| --- | --- |
| El instalador indica que falta Virtual Machine Platform | Seguir la preparación de WSL 2 de esta guía: PowerShell como administrador, `wsl --install --no-distribution`, reiniciar Windows y repetir la instalación de Docker. |
| Docker no muestra Server | Abrir Docker Desktop y esperar al motor Linux. |
| Compose indica POSTGRES_PASSWORD o PGADMIN_DEFAULT_PASSWORD sin valor | Crear `.env` desde `.env.example` dentro de `backend`, completar ambas variables y guardar el archivo sin extensión `.txt`. |
| Angular muestra ECONNREFUSED 127.0.0.1:3000 | Iniciar la API en otra terminal y comprobar su perfil `http`; revisar sus errores antes de continuar. |
| El celular no abre localhost:4300 | `localhost` es el propio celular. Utilizar la IPv4 Wi-Fi de la laptop y el arranque de Angular para red local. |
| En la IP de la laptop carga el fondo pero queda en blanco | Actualizar la corrección de presencia de `app.ts` e `id-presencia.ts`, reiniciar Angular y revisar la consola si persiste. |
| Puerto ocupado | Identificar el proceso o contenedor antes de cambiar de puerto o de instalación. |
| Falla la clave de PostgreSQL | La clave de un volumen ya creado debe coincidir con la configuración privada de la API. |
| La API funciona, Angular falla | Probar primero `http://localhost:3000/api/carreras` y luego `http://localhost:4300/api/carreras`; revisar el proxy. |
| Error 500 por `public.valoraciones` | Puede estar ejecutándose una API antigua contra el esquema actual. Identificar qué ocupa el puerto 3000 e iniciar el código compatible; no recrear tablas retiradas para ocultarlo. |
| Catálogo vacío | Comprobar si existe una ficha publicada con sus controles y autorización válidos. |
| No llega correo | Con `SMTP_HABILITADO=false` no se envía; revisar configuración e intentos si está habilitado. |
| PDF registrado que no abre | Revisar `Storage:Ruta` y que se hayan restaurado también los archivos. |

La API se comprueba en `/api/carreras`; su raíz puede responder 404. En otra terminal se puede usar `curl.exe --fail http://localhost:3000/api/carreras`. La sesión usa una cookie; mantené el mismo host en el navegador. No hace falta Live Server ni abrir archivos HTML a doble clic.
