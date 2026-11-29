# Cuentas ficticias para practicar

Esta carga es opcional y corresponde a una base local de práctica recién instalada. No utiliza las cuentas del servidor público y no modifica contraseñas de personas existentes.

## Cuentas incluidas

| Rol | Correo ficticio | Contraseña de prueba |
| --- | --- | --- |
| Superadministrador | `superadmin@scriptorium.test` | `super123` |
| Administrador | `admin@scriptorium.test` | `admin123` |
| Biblioteca | `biblioteca@scriptorium.test` | `biblioteca123` |
| Docente revisor | `docente@scriptorium.test` | `docente123` |
| Estudiante | `estudiante@scriptorium.test` | `estudiante123` |
| Lector | `lector@scriptorium.test` | `lector123` |

Son contraseñas públicas y sencillas para estas cuentas ficticias; no son claves para una instalación pública. El SQL guarda sus hashes compatibles con ASP.NET Core, no las contraseñas originales. Las seis cumplen el mínimo de ocho caracteres que exige la API.

La cuenta Estudiante tiene una carrera y un docente asignados. También se crean dos fichas de práctica en Borrador y En revisión; no están publicadas ni incluyen autorizaciones o PDF reales. El catálogo puede seguir vacío hasta publicar correctamente una ficha.

## Carga usando Compose

Desde `backend`, con PostgreSQL ya inicializado y `SMTP_HABILITADO=false`:

```powershell
$proyecto = 'scriptorium-archivum'
docker compose -f docker-compose.yml -p $proyecto cp .\datos-prueba.sql postgres:/tmp/scriptorium-datos-prueba.sql
if ($LASTEXITCODE -ne 0) { throw 'No se pudo copiar la carga de práctica' }
docker compose -f docker-compose.yml -p $proyecto exec -T postgres psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -f /tmp/scriptorium-datos-prueba.sql
if ($LASTEXITCODE -ne 0) { throw 'La carga no se completó; revisar el error' }
```

Usá el nombre real de tu instalación en `$proyecto`. El script comprueba dentro de una transacción que no existan usuarios ni trabajos; si los hay, aborta. No borres tus datos para poder ejecutarlo ni lo utilices para cambiar las claves de una base existente.

## Carga en el servidor manual

Si elegiste la opción manual de [PostgreSQL y SQL](POSTGRES-Y-SQL.md), usá su contenedor en lugar de Compose:

```powershell
$contenedor = 'scriptorium-postgres-manual'
docker cp .\datos-prueba.sql "${contenedor}:/tmp/scriptorium-datos-prueba.sql"
if ($LASTEXITCODE -ne 0) { throw 'No se pudo copiar la carga de práctica' }
docker exec $contenedor psql -X -v ON_ERROR_STOP=1 -U postgres -d scriptorium_archivum -f /tmp/scriptorium-datos-prueba.sql
if ($LASTEXITCODE -ne 0) { throw 'La carga no se completó' }
```

## Ingresar

Iniciá la API y Angular según [la instalación completa](INSTALACION-PASO-A-PASO.md), abrí `http://localhost:4300/ingresar` y usá uno de los pares de la tabla. Son cuentas de la API real local, distintas de las cuentas del modo `demo` del navegador.

Después seguí [la guía de uso por roles](USO-DEL-SISTEMA.md). Para probar correo se necesita configurar y autorizar el envío en un entorno apropiado: con SMTP deshabilitado se puede comprobar el registro de los avisos, pero no su entrega ni la recuperación por email.
