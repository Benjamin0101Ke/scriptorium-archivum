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

Antes de iniciar la API, comprobar que terminó la carga del esquema:

```powershell
docker compose -f docker-compose.yml -p scriptorium-archivum exec -T postgres psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -c "SELECT count(*) AS tablas_publicas FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
```

Debe devolver **30**. `pg_isready` por sí solo no verifica que se hayan ejecutado todos los SQL. El recuento tampoco sustituye revisar los registros si hubo errores de inicialización.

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

Si Angular muestra `ECONNREFUSED 127.0.0.1:3000`, no hay conexión con la API en el puerto esperado. Abrir otra terminal en `backend/APIScriptoriumArchivum`, ejecutar `dotnet run --launch-profile http` y revisar que muestre `Now listening on: http://localhost:3000`. Si falla, resolver el error que muestra esa terminal; reiniciar Angular no sustituye arrancar la API.

## 6. Entrar y comprobar el sistema

El catálogo puede estar vacío hasta que se publique un trabajo. Para una base nueva sin usuarios ni trabajos, seguir la [carga opcional de cuentas de prueba](CUENTAS-DE-PRUEBA.md). Si se registran cuentas propias, seguir el [primer acceso administrativo](PRIMER-ACCESO.md). Las contraseñas del `.env` no sirven para iniciar sesión en la aplicación.

La [guía de uso](USO-DEL-SISTEMA.md) explica sesión, perfil, envíos, revisiones, publicación y favoritos. Con `SMTP_HABILITADO=false` no se envían correos ni códigos de recuperación por correo.

## 7. Abrir desde el celular en el mismo Wi-Fi

`localhost` apunta al dispositivo donde se escribe: en el celular significa el propio teléfono. Para entrar al proyecto de la laptop:

1. Mantener la API y Docker ejecutándose en la laptop.
2. En la terminal de Angular, pulsar **Ctrl + C** y, desde `frontend`, iniciar:

   ```powershell
   npm.cmd start -- --configuration integration --host 0.0.0.0 --port 4300
   ```

3. En otra terminal de la laptop, ejecutar `ipconfig` y buscar **Dirección IPv4** en el adaptador **Wi-Fi**. No utilizar la dirección de `vEthernet`, WSL o un adaptador desconectado.
4. Conectar el celular al mismo Wi-Fi y abrir `http://IP-DE-LA-LAPTOP:4300/`, sustituyendo el texto por la IPv4 real. Por ejemplo, si fuera `192.168.1.127`, abrir `http://192.168.1.127:4300/`. La IP puede cambiar al reconectarse; también aparece como `Network` en la terminal de Angular.
5. Si Windows solicita permiso para Node.js, permitir el acceso en **redes privadas**. Si no conecta, revisar que la red doméstica sea privada y que el Firewall permita Node.js en ese perfil; no desactivar todo el Firewall. Algunas redes de invitados o extensores aíslan los dispositivos: comprobar esa configuración si sigue sin conectar.

Desde el celular, `http://IP-DE-LA-LAPTOP:4300/api/carreras` debe devolver JSON. Angular recibe las solicitudes y su proxy conecta con `127.0.0.1:3000` dentro de la laptop. No es necesario exponer PostgreSQL, pgAdmin ni el puerto 3000 a la red, ni cambiar el destino del proxy por la IP del teléfono.

El aviso de Angular sobre el servidor de desarrollo es esperado al escuchar en `0.0.0.0`. Utilizarlo solo para pruebas en una red de confianza; no abrir puertos del router para publicarlo en Internet.

Si carga el fondo pero la página queda en blanco, comprobar que la copia incluye la corrección de arranque en `frontend/src/app/app.ts` y `frontend/src/app/core/id-presencia.ts`. El identificador de presencia utiliza `crypto.getRandomValues` para funcionar también en HTTP por IP. Tras actualizar esos archivos, reiniciar Angular y recargar el navegador. La pantalla por sí sola no confirma la causa: si persiste, revisar los errores del navegador y de las terminales. El modo `demo` utiliza otras funciones criptográficas y no es el modo indicado para esta prueba de integración.

## 8. Volver a abrir el proyecto otro día

No hay que crear otra base ni volver a ejecutar todos los SQL. Abrir Docker Desktop, entrar en `backend` y ejecutar `docker compose -f docker-compose.yml -p scriptorium-archivum start` para los contenedores ya creados. Después, desde `backend/APIScriptoriumArchivum`, ejecutar `dotnet run --launch-profile http`. En otra terminal de `frontend`, ejecutar el comando de Angular del paso 5 o del paso 7, según se utilice solo la laptop o también el celular.

Las rutas privadas se conservan para ese usuario de Windows. Si se mueve la carpeta o se usa otra copia, volver a registrarlas con los comandos del paso 4. `npm ci` se necesita al preparar la copia o actualizar las dependencias; no es necesario repetirlo en cada arranque sin cambios. Para apagar, detener API y Angular con **Ctrl + C** y ejecutar `docker compose -f docker-compose.yml -p scriptorium-archivum stop` desde `backend`, sin borrar los volúmenes.
