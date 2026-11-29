# Crear PostgreSQL y cargar los SQL

Estos comandos se ejecutan en **PowerShell, dentro de `backend`**. Utilizan PostgreSQL 17. Elegí una de las dos opciones de instalación nueva: Compose automático o carga manual. No ejecutes ambos métodos sobre la misma base.

## Opción A: Docker Compose y carga automática

Es el método utilizado por el proyecto. Prepará primero `backend/.env` según [la instalación completa](INSTALACION-PASO-A-PASO.md).

```powershell
$proyecto = 'scriptorium-archivum'
docker compose -f docker-compose.yml -p $proyecto up -d postgres pgadmin
if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar la instalación' }

docker compose -f docker-compose.yml -p $proyecto ps
docker compose -f docker-compose.yml -p $proyecto exec -T postgres pg_isready -h 127.0.0.1 -U postgres -d scriptorium_archivum
```

En una instalación existente usá su nombre real en `$proyecto`. Podés consultarlo con `docker compose ls`. Cambiarlo puede seleccionar otros contenedores y volúmenes; no actualiza los anteriores.

Compose crea el servidor y sus volúmenes. La imagen de PostgreSQL crea `scriptorium_archivum` y ejecuta los **26 archivos** montados desde `sql-init`, ordenados por nombre, únicamente cuando inicializa un volumen vacío. **No hay que volver a cargarlos manualmente después.** `datos-prueba.sql` no forma parte de esa carga automática.

Esperá a que `pg_isready` acepte conexiones. Para revisar la inicialización:

```powershell
docker compose -f docker-compose.yml -p $proyecto logs --tail 100 postgres
docker compose -f docker-compose.yml -p $proyecto exec -T postgres psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -c "SELECT count(*) AS tablas_publicas FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
```

La comprobación debe devolver **30 tablas**. Que el servidor acepte conexiones no demuestra por sí solo que todos los SQL hayan terminado correctamente. Revisá los errores antes de iniciar la API.

## Opción B: crear un servidor y cargar cada SQL manualmente

Este procedimiento es una alternativa para practicar la instalación. Crea otro contenedor y otro volumen; no monta `sql-init`, por lo que sus SQL se ejecutan con el bucle del siguiente apartado.

### 1. Crear el servidor vacío

Elegí nombres y un puerto que no estén ocupados. Si esos nombres ya existen, comprobá qué contienen antes de continuar. No borres un volumen para repetir el ejercicio.

```powershell
$contenedor = 'scriptorium-postgres-manual'
$volumen = 'scriptorium-postgres-manual-datos'
$clavePostgres = Read-Host 'Contraseña nueva para PostgreSQL' -AsSecureString
$env:POSTGRES_PASSWORD = [Net.NetworkCredential]::new('', $clavePostgres).Password
try {
    docker run -d --name $contenedor `
        --publish 127.0.0.1:5440:5432 `
        --env POSTGRES_USER=postgres `
        --env POSTGRES_DB=scriptorium_archivum `
        --env POSTGRES_PASSWORD `
        --mount "type=volume,source=$volumen,target=/var/lib/postgresql/data" `
        postgres:17
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear PostgreSQL' }
}
finally {
    Remove-Item Env:POSTGRES_PASSWORD -ErrorAction SilentlyContinue
}

docker exec $contenedor pg_isready -h 127.0.0.1 -U postgres -d scriptorium_archivum
```

Repetí solamente `pg_isready` hasta que acepte conexiones. La contraseña no se muestra al escribirla; `docker run` recibe el nombre de la variable, no su valor en el argumento. En esta opción, la API debe usar `POSTGRES_PORT=5440` en su `.env` y la misma contraseña que acabás de elegir. La contraseña de un volumen existente no cambia al modificar una variable.

### 2. Cargar todos los SQL, en orden

Seguís en `backend`, con `$contenedor` definido. El bloque comprueba que no haya tablas antes de cargar el esquema. Se detiene en el primer error y muestra qué archivo estaba ejecutando.

```powershell
$ErrorActionPreference = 'Stop'
$tablas = docker exec $contenedor psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
if ($LASTEXITCODE -ne 0) { throw 'No se pudo consultar la base' }
if ([int]$tablas -ne 0) { throw 'La base no está vacía: no cargar todos los SQL' }

$scripts = @(Get-ChildItem -LiteralPath '.\sql-init' -Filter '*.sql' -File | Sort-Object Name)
if ($scripts.Count -eq 0) { throw 'No se encontraron los SQL' }
foreach ($script in $scripts) {
    Write-Host "Ejecutando $($script.Name)"
    docker cp $script.FullName "${contenedor}:/tmp/scriptorium-inicial.sql"
    if ($LASTEXITCODE -ne 0) { throw "No se pudo copiar $($script.Name)" }
    docker exec $contenedor psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -f /tmp/scriptorium-inicial.sql
    if ($LASTEXITCODE -ne 0) { throw "Falló $($script.Name). Revisar antes de continuar" }
}
```

`docker cp` copia un archivo al contenedor. `docker exec` ejecuta `psql` dentro de él. `-d` selecciona la base, `-f` ejecuta el archivo y `ON_ERROR_STOP=1` impide seguir ocultando errores. La copia conserva los bytes del SQL, incluidos sus caracteres UTF-8.

No se promete una única transacción para los 26 archivos: varios contienen sus propias transacciones. Si hay un fallo, inspeccioná la base parcial; no ejecutes ciegamente todo el bloque otra vez.

### 3. Orden de los archivos incluidos

Los números repetidos se ordenan por el nombre completo. No omitas los archivos de nombres antiguos: son pasos de la construcción del esquema final.

```text
01_crear_base_de_datos.sql
02_crear_tablas.sql
03_funciones_procedimientos_triggers.sql
04_perfil_usuarios.sql
05_recuperacion_y_roles.sql
06_fotos_y_complementos.sql
07_oferta_academica.sql
08_planes_estudio.sql
09_departamentos.sql
10_valoraciones.sql
11_tipos_trabajo.sql
12_avisos_y_docentes.sql
13_archivos_grandes.sql
13_logs_y_reenvio_correo.sql
14_administracion.sql
14_estrellas_por_favoritos.sql
15_planes_fmo_y_areas.sql
15_revision_docente.sql
16_planes_portal_fmo.sql
17_logs_y_reenvio_correo.sql
18_panel_docente.sql
19_integracion_repositorio.sql
20_copia_interna_bitacora.sql
20_estrellas_y_vista.sql
21_indice_favoritos.sql
22_depurar_estructuras_sin_uso.sql
```

Aunque un archivo se llame `10_valoraciones.sql`, el resultado vigente cuenta favoritos activos; no ofrece calificaciones de una a cinco estrellas.

### 4. Comprobar el resultado

```powershell
docker exec $contenedor psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -c "SELECT count(*) AS tablas_publicas FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';"
docker exec $contenedor psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -c "SELECT count(*) AS columnas FROM information_schema.columns c JOIN information_schema.tables t USING(table_catalog,table_schema,table_name) WHERE c.table_schema='public' AND t.table_type='BASE TABLE';"
docker exec $contenedor psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -c "SELECT count(*) AS claves_foraneas FROM pg_constraint WHERE contype='f' AND connamespace='public'::regnamespace;"
```

Resultados: **30 tablas, 224 columnas de tablas y 55 claves foráneas**. La vista `vw_estrellas_por_trabajo` se cuenta aparte. El esquema privado `respaldo_depuracion` tampoco se mezcla con `public`.

El servidor manual se administra con `docker stop $contenedor` y `docker start $contenedor`; no pertenece al proyecto Compose de la opción A.

## Cuentas ficticias opcionales

Solo para una base de práctica sin usuarios ni trabajos, seguí la [carga de cuentas de prueba](CUENTAS-DE-PRUEBA.md). El script se niega a cargar si ya existen cuentas o trabajos. No se ejecuta automáticamente ni restablece contraseñas existentes.

## Si la base ya contiene datos

No cargues todos los SQL. Guardá un [respaldo](../backend/pruebas/RESPALDO.txt), detené las escrituras, compará el esquema instalado con los cambios de la versión que vas a ejecutar y ensayá las actualizaciones necesarias en una restauración aislada. No hay una tabla de migraciones de EF que identifique automáticamente cuáles de estos SQL faltan.

Actualizar los archivos SQL del repositorio o reiniciar PostgreSQL no actualiza un volumen existente. Tampoco se utiliza `dotnet ef database update` para aplicar estos archivos. La [guía de depuración](../backend/documentacion/DEPURACION.md) trata específicamente el SQL 22; no sustituye la comprobación del resto del esquema.
