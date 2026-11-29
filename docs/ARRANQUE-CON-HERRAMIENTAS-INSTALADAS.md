# Arrancar con Docker Desktop, .NET 10 y Node.js instalados

Esta guía comienza después de instalar las herramientas en Windows. El proyecto debe estar descargado y extraído por completo. No se necesita Git si se descargó como ZIP. Para instalar las herramientas o resolver el requisito de WSL 2, consultar la [instalación completa](INSTALACION-PASO-A-PASO.md).

## 1. Abrir Docker y comprobar las herramientas

Abrir **Docker Desktop** desde Inicio y esperar a que arranque el motor Linux. En PowerShell, desde cualquier carpeta:

```powershell
docker version
docker compose version
dotnet --list-sdks
node --version
npm.cmd --version
```

`docker version` debe mostrar **Client y Server**, sin error de conexión. Si solo muestra Client y un error de `docker_engine`, todavía no hay conexión con el motor: abrir Docker Desktop y revisar su estado antes de continuar. Tener Docker instalado no significa que esté ejecutándose.

.NET debe listar un **SDK 10**. Node debe ser compatible con el CLI del proyecto: `^22.22.3 || ^24.15.0 || >=26.0.0`. No hace falta instalar Angular globalmente.

## 2. Entrar en backend y completar el .env

Abrir la carpeta extraída y después `backend`. Abrir PowerShell allí. También se puede entrar mediante la ruta completa; este ejemplo corresponde a una descarga ZIP en la cuenta `angui`:

```powershell
Set-Location "C:\Users\angui\Downloads\scriptorium-archivum-main\backend"
```

Sustituir la ruta por la ubicación real del proyecto en cada laptop. Desde `backend`:

```powershell
if (!(Test-Path -LiteralPath '.env')) {
    Copy-Item -LiteralPath '.env.example' -Destination '.env'
}
notepad .env
```

En el Bloc de notas, completar las dos variables que vienen vacías. Para una **instalación local nueva de práctica**, se pueden utilizar estos valores de ejemplo:

```dotenv
POSTGRES_PASSWORD=admin123
PGADMIN_DEFAULT_PASSWORD=admin123
```

Conservar las demás líneas de la plantilla, incluidos los puertos y `SMTP_HABILITADO=false`. Guardar con **Ctrl + S** y cerrar el editor. El nombre debe ser exactamente `.env`, sin extensión `.txt`. Este archivo es privado y no se publica.

Estas claves son de PostgreSQL y pgAdmin; no crean cuentas de la aplicación. Si la base ya existía, conservar su contraseña real: editar el `.env` no cambia la contraseña guardada en PostgreSQL. El correo permanece desactivado hasta configurar SMTP externo.

## 3. Iniciar PostgreSQL y pgAdmin

Seguir en `backend` y ejecutar:

```powershell
docker compose -f docker-compose.yml -p scriptorium-archivum up -d postgres pgadmin
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron iniciar los contenedores; revisar Docker y el archivo .env' }
docker compose -f docker-compose.yml -p scriptorium-archivum ps
docker compose -f docker-compose.yml -p scriptorium-archivum exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d scriptorium_archivum
```

La primera ejecución puede tardar mientras descarga las imágenes e inicializa la base. El último comando debe indicar **accepting connections**. Si aún está iniciando, esperar y repetir la comprobación. Si falla la inicialización, revisar:

```powershell
docker compose -f docker-compose.yml -p scriptorium-archivum logs --tail 100 postgres
```

Si aparece `POSTGRES_PASSWORD` o `PGADMIN_DEFAULT_PASSWORD` sin valor, volver al paso 2 y guardar ambos valores en el `.env` de `backend`.

Los **26 SQL de `sql-init` se cargan automáticamente y en orden** al crear un volumen vacío. No ejecutarlos otra vez manualmente sobre esa base. Para la alternativa de carga manual, consultar [PostgreSQL y SQL](POSTGRES-Y-SQL.md). En una instalación existente conservar su nombre de proyecto Compose y sus volúmenes; no usar `down -v` para corregir errores.

pgAdmin está en `http://localhost:5052`. Con la plantilla, su correo de acceso es `admin@scriptorium.dev` y la contraseña es el valor de `PGADMIN_DEFAULT_PASSWORD`. Para registrar PostgreSQL dentro de pgAdmin: host `postgres`, puerto `5432`, usuario `postgres`, base `scriptorium_archivum` y contraseña `POSTGRES_PASSWORD`.

## 4. Configurar e iniciar la API

En la misma terminal, todavía desde `backend`:

```powershell
Set-Location .\APIScriptoriumArchivum
$archivoEntorno = (Resolve-Path -LiteralPath '..\.env').Path
$carpetaDocumentos = [IO.Path]::GetFullPath((Join-Path (Get-Location).Path '..\storage\trabajos'))
New-Item -ItemType Directory -Path $carpetaDocumentos -Force | Out-Null
dotnet user-secrets set "ArchivoEntorno" "$archivoEntorno"
if ($LASTEXITCODE -ne 0) { throw 'No se pudo registrar la ruta del archivo .env' }
dotnet user-secrets set "Storage:Ruta" "$carpetaDocumentos"
if ($LASTEXITCODE -ne 0) { throw 'No se pudo registrar la carpeta de documentos' }
dotnet restore
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron restaurar los paquetes .NET' }
dotnet build --no-restore
if ($LASTEXITCODE -ne 0) { throw 'La API no compila' }
dotnet run --no-build --launch-profile http
```

Si ya se abrió la terminal dentro de `APIScriptoriumArchivum`, omitir únicamente la primera línea `Set-Location .\APIScriptoriumArchivum`; no entrar dos veces. Las rutas restantes se calculan a partir de esa carpeta y no dependen del nombre de usuario de Windows.

Mantener esta terminal abierta. Abrir `http://localhost:3000/api/carreras` y comprobar que devuelve datos JSON. La raíz `http://localhost:3000/` puede responder 404. Si la API muestra un error, resolverlo antes de iniciar Angular.

## 5. Iniciar Angular en otra terminal

Abrir **otra PowerShell** dentro de la carpeta `frontend` de la misma copia. Por ejemplo:

```powershell
Set-Location "C:\Users\angui\Downloads\scriptorium-archivum-main\frontend"
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw 'No se pudieron instalar las dependencias de Angular' }
npm.cmd start -- --configuration integration --host localhost --port 4300
```

Sustituir la ruta por la ubicación real. `npm ci` instala las versiones del archivo de bloqueo, incluido el CLI de Angular. La configuración `integration` conecta con la API real mediante el proxy y HttpClient.

Cuando Angular termine de compilar, abrir **http://localhost:4300/**. Mantener abiertos Docker Desktop y las terminales de API y Angular. Si la API funciona pero Angular no conecta, comprobar `http://localhost:4300/api/carreras` y revisar los mensajes de ambas terminales.

## 6. Entrar y comprobar el sistema

El catálogo puede estar vacío hasta que se publique un trabajo. Para una base nueva sin usuarios ni trabajos, seguir la [carga opcional de cuentas de prueba](CUENTAS-DE-PRUEBA.md). Si se registran cuentas propias, seguir el [primer acceso administrativo](PRIMER-ACCESO.md). Las contraseñas del `.env` no sirven para iniciar sesión en la aplicación.

La [guía de uso](USO-DEL-SISTEMA.md) explica sesión, perfil, envíos, revisiones, publicación y favoritos. Con `SMTP_HABILITADO=false` no se envían correos ni códigos de recuperación por correo.
