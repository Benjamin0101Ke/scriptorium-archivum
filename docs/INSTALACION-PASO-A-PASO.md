# Instalar y abrir Scriptorium Archivum en Windows

La instalación se ejecuta en localhost. Docker Compose inicia PostgreSQL 17 y pgAdmin. La API ASP.NET Core se ejecuta desde Visual Studio o con `dotnet run`. Angular se inicia por separado y consume la API mediante HttpClient y un proxy local.

## 1. Herramientas

Instalar Docker Desktop, .NET 10 y Node.js compatible con `frontend/package.json`. Visual Studio debe incluir soporte para ASP.NET Core si se utiliza para ejecutar la API.

Abrir Docker Desktop y comprobar en PowerShell:

```powershell
docker version
dotnet --version
node --version
npm.cmd --version
```

Docker debe mostrar Client y Server. Si el motor todavía está iniciando, esperar antes de continuar.

## 2. Obtener el proyecto y preparar el archivo privado

Para una instalación nueva:

```powershell
git clone --branch main https://github.com/Benjamin0101Ke/scriptorium-archivum.git
Set-Location scriptorium-archivum/backend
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
docker compose -p scriptorium-archivum up -d postgres pgadmin
docker compose -p scriptorium-archivum ps
docker compose -p scriptorium-archivum exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d scriptorium_archivum
```

El resultado de `pg_isready` debe indicar que acepta conexiones. El nombre `scriptorium-archivum` identifica esta instalación; si la existente utiliza otro nombre, conservarlo en todos los comandos.

Los SQL de `backend/sql-init` se ejecutan en orden al inicializar un volumen vacío. El esquema activo final tiene 30 tablas, 224 columnas, 55 claves foráneas y una vista. Una base con datos requiere respaldo y aplicar únicamente los SQL pendientes; reiniciar Docker no los vuelve a ejecutar. Consultar [la guía del backend](../backend/README.md).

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

pgAdmin comparte la red de Compose con PostgreSQL, por eso usa `postgres:5432`. La API y los clientes ejecutados directamente en Windows usan `localhost:5433` con los valores de ejemplo. La contraseña de pgAdmin y la de PostgreSQL son distintas.

## 5. Configurar e iniciar la API

Desde `backend`, entrar en la carpeta del proyecto y registrar las rutas privadas:

```powershell
Set-Location .\APIScriptoriumArchivum
$archivoEntorno = (Resolve-Path -LiteralPath '..\.env').Path
$carpetaDocumentos = [IO.Path]::GetFullPath((Join-Path (Get-Location).Path '..\storage\trabajos'))
New-Item -ItemType Directory -Path $carpetaDocumentos -Force | Out-Null
dotnet user-secrets set "ArchivoEntorno" "$archivoEntorno"
dotnet user-secrets set "Storage:Ruta" "$carpetaDocumentos"
dotnet run --launch-profile http
```

También se puede abrir `backend/APIScriptoriumArchivum.slnx` en Visual Studio y ejecutar el perfil `http` después de configurar esas rutas. Utilizar una sola forma de inicio a la vez.

La API escucha en `http://localhost:3000`. Comprobar `http://localhost:3000/api/carreras`. La raíz `/` puede responder 404 porque no tiene una página definida.

`Program.cs` llama a `EntornoPrivado.Cargar`. Este lector completa la cadena `ConnectionStrings:Scriptorium` de `appsettings.json` con la contraseña y el puerto del archivo privado. Npgsql y Entity Framework utilizan esa cadena para conectarse a PostgreSQL. Compose inicia la base, pero no realiza la conexión de C# por la API.

## 6. Iniciar Angular

Abrir otra terminal en la carpeta `frontend` del repositorio:

```powershell
npm.cmd ci
npm.cmd start -- --configuration integration --host 127.0.0.1 --port 4301
```

Abrir `http://127.0.0.1:4301` y mantener ambas terminales abiertas. `127.0.0.1` es la dirección local de la misma computadora. El proxy de `frontend/proxy.conf.json` reenvía `/api` hacia la API del puerto 3000. Si cambia ese puerto, ajustar el proxy y reiniciar Angular.

La configuración `integration` usa la API real. El modo `demo` utiliza datos simulados y no sirve para comprobar PostgreSQL. No se necesita Live Server para iniciar Angular.

## 7. Comprobar datos y archivos

1. Consultar las carreras y el catálogo. El catálogo puede estar vacío hasta que Biblioteca publique una ficha válida.
2. Registrar una cuenta de prueba desde la aplicación. Actualizar `usuarios` en pgAdmin y comprobar su registro.
3. Cerrar sesión y volver a ingresar. Revisar el perfil y seleccionar una carrera para utilizar el flujo de envíos.
4. Probar los permisos con cuentas autorizadas para cada rol. Biblioteca comprueba los controles antes de publicar; la revisión docente no publica automáticamente.

Las contraseñas se conservan como hash. Los PDF y anexos se guardan en la carpeta indicada por `Storage:Ruta`; PostgreSQL conserva sus referencias. Las fotos de perfil se guardan en `usuarios.foto_perfil`. Respaldar la base y los documentos conjuntamente según [el procedimiento de respaldo](../backend/pruebas/RESPALDO.txt).

El archivo `backend/datos-prueba.sql` es opcional y solo corresponde a una base aislada sin datos reales. No debe cargarse automáticamente al instalar ni utilizarse para sustituir registros existentes. La [colección de Postman](../backend/pruebas/Scriptorium.postman_collection.json) permite consultar el contrato desde un cliente HTTP.

## 8. Detener y continuar

Detener Angular con Ctrl+C y la API desde Visual Studio o con Ctrl+C en su terminal. Desde `backend`, detener o iniciar únicamente los contenedores:

```powershell
docker compose -p scriptorium-archivum stop
docker compose -p scriptorium-archivum start
```

Volver a iniciar la API y Angular por separado. No utilizar `down -v` sobre una instalación que se desea conservar: elimina sus volúmenes.

El repositorio comparte código, estructura SQL y ejemplos de configuración. Los `.env` reales, credenciales, documentos de usuarios, respaldos y materiales personales de estudio permanecen fuera del repositorio.
