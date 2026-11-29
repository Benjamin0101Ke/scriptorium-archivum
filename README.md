<p align="center"><img src="frontend/public/logo.jpeg" width="88" alt="Scriptorium Archivum"></p>

# Scriptorium Archivum

Repositorio digital de proyectos y trabajos de grado de la **Universidad de El Salvador · Facultad Multidisciplinaria Oriental**. Reúne consulta pública, recepción de trabajos, revisión docente y publicación controlada por Biblioteca.

La interfaz utiliza Angular y HttpClient y se conecta a una API ASP.NET Core con Entity Framework Core y PostgreSQL. PostgreSQL y pgAdmin se ejecutan con Docker Compose; la API se inicia desde Visual Studio, VS Code o la terminal de .NET.

Para instalarlo a mano, seguí [el paso a paso completo](docs/INSTALACION-PASO-A-PASO.md), [los comandos de PostgreSQL y todos los SQL](docs/POSTGRES-Y-SQL.md) y [la guía de uso por roles](docs/USO-DEL-SISTEMA.md).

![Catálogo académico](docs/imagenes/catalogo.png)

> Todas las capturas utilizan cuentas, nombres y trabajos ficticios de demostración.

## Funciones

- Búsqueda por título, tema, resumen y nombre o apellido del autor.
- Filtros por departamento, carrera, área temática, año y tipo. Carrera, Área temática y Año tienen búsqueda interna y hasta cinco opciones visibles antes de desplazarse.
- Fichas, lectura del PDF autorizado, apertura en otra pestaña y descarga de recursos permitidos.
- Favoritos por cuenta. Las estrellas representan **veces guardado en favoritos**, no calificaciones.
- Envíos PDF de hasta **6 GB**, con transferencia por partes para archivos grandes. El tipo **Proyecto de software** se recibe mediante un enlace HTTPS.
- Complementos Word, Excel, PowerPoint, ZIP/RAR, código y otros archivos. Se descargan en su formato original; el visor principal corresponde al PDF.
- Docente asignado y correo, observaciones recibidas e historial por versión.
- Envío de una [versión corregida](docs/VERSIONES-CORREGIDAS-20261126.md) cuando hay cambios solicitados, decisión desfavorable o constancia revocada; conserva el original y vuelve a revisión.
- Administración de cuentas, roles, habilitación, asignaciones y datos académicos.
- Recuperación de contraseña por correo, opción de mostrarla y compatibilidad con el gestor del navegador.
- Actualización automática de listas, estados, favoritos y asignaciones, conservando los campos todavía no guardados.
- Lista de fichas de Biblioteca con desplazamiento interno y filtro visible.
- Copia institucional de los eventos registrados en bitácora, con responsable, motivo y destinatarios. Consulta la [configuración y validación](docs/COPIAS-INTERNAS-20261125.md).
- Modo claro u oscuro, adaptación a móvil, iconos originales y transiciones que se pueden omitir y respetan la preferencia de reducir movimiento.
- Navegación compacta con botón Menú en móvil y tableta; tarjetas de roles con iconos y títulos separados. [Validación del diseño](docs/MOVIL-20261125.md).

## Búsqueda dentro de los desplegables

Escribe `ingeniería` dentro de Carrera. Al completar `ingeniería en sistemas`, la lista se reduce a la carrera coincidente. La búsqueda no distingue entre letras con o sin tilde.

![Búsqueda interna de Carrera y campo Autor](docs/imagenes/busqueda.png)

## Espacios y permisos

| Rol | Funciones principales |
| --- | --- |
| Lector | Consultar catálogo y recursos autorizados, guardar favoritos y gestionar su perfil. |
| Estudiante | Enviar trabajos, consultar su docente, adjuntar complementos y revisar observaciones. |
| Docente revisor | Revisar trabajos de estudiantes asignados y registrar **Conforme** o **Requiere cambios**, con historial por versión. |
| Biblioteca | Corregir metadatos, verificar ejemplar y evidencias, gestionar autorizaciones, publicar y retirar fichas. |
| Administrador | Gestionar cuentas, roles permitidos, habilitación, perfiles, asignaciones y actividad reciente. |
| Superadministrador | Acceder a todos los espacios y gestionar también las cuentas con privilegios superiores. |

Los permisos se comprueban en la API. Ocultar un botón no sustituye esa comprobación.

![Superadministración e iconos propios](docs/imagenes/roles.png)

## Del envío a la publicación

```mermaid
flowchart LR
    A[Estudiante envía PDF o enlace] --> B[Trabajo en revisión]
    B --> C[Docente registra observaciones]
    B --> D[Biblioteca revisa ejemplar y evidencias]
    C --> D
    D --> E{Controles completos}
    E -->|Sí| F[Publicación y recursos autorizados]
    E -->|Faltan controles| B
    F --> G[Catálogo y favoritos]
```

La revisión docente **no publica automáticamente** un trabajo. La decisión de Biblioteca y los permisos corresponden al ejemplar verificado. Al cambiar de versión se exige revisar el nuevo ejemplar y se mantienen las observaciones anteriores.

Los proyectos de software se registran sin PDF cuando su tipo es Proyecto de software. Biblioteca conserva el control sobre la publicación de la ficha y la habilitación del enlace externo.

![Envío de un proyecto mediante HTTPS](docs/imagenes/envios.png)

### Panel docente

Incluye resumen, búsqueda, filtros, apertura del recurso y observaciones de entre 10 y 5000 caracteres. Una reasignación o cambio de ejemplar se vuelve a comprobar antes de guardar.

![Panel docente con datos ficticios](docs/imagenes/docente.png)

### Favoritos y móvil

Las tarjetas mantienen la presentación del catálogo y permiten abrir la ficha o quitarla de la colección personal.

![Colección de favoritos](docs/imagenes/favoritos.png)

<p align="center"><img src="docs/imagenes/movil.png" width="280" alt="Favoritos en una pantalla de 390 píxeles"></p>

## Diseño de la base de datos

El [análisis de uso del esquema](backend/documentacion/USO-DEL-ESQUEMA.md) detalla las operaciones que utilizan cada tabla, las dependencias SQL y los módulos pendientes o reservados.

El total de la base de datos es **30 tablas activas en `public`: 29 para las entidades y operaciones del sistema, mas `configuracion_correo_bitacora` para configurar las copias institucionales de la bitacora por correo**. Esta ultima es una tabla fisica y forma parte del diseno. Guarda una unica fila con `unica`, el correo `destino` y el interruptor `habilitado`; no almacena claves SMTP ni mensajes. Se utiliza para que las funciones y el trigger de PostgreSQL consulten directamente si deben generar la copia y a que direccion enviarla. El destino y la habilitacion pueden cambiarse mediante SQL sin reiniciar la API para esos ajustes. La conexion y las credenciales SMTP se mantienen en el `.env` privado. Los diagramas y el diccionario describen las 30 tablas del esquema activo. El esquema activo después del SQL 22 tiene 224 columnas de tablas y 55 claves foráneas. Los valores retirados se conservan en el esquema privado `respaldo_depuracion`.

### Diagrama entidad-relación (DER)

[![Diagrama entidad-relación de la base de datos](docs/diagramas/der-base-datos.png)](backend/documentacion/DER%20revisado%20-%20Scriptorium_archivum.pdf)

[Abrir PDF del DER](backend/documentacion/DER%20revisado%20-%20Scriptorium_archivum.pdf) · [Descargar editable de Draw.io](backend/documentacion/DER%20actualizado%20-%20Scriptorium_archivum.drawio)

### Modelo relacional

[![Modelo relacional de la base de datos](docs/diagramas/modelo-relacional.png)](backend/documentacion/Modelo%20relacional%20corregido%20-%20Scriptorium_archivum.pdf)

[Abrir PDF del modelo relacional](backend/documentacion/Modelo%20relacional%20corregido%20-%20Scriptorium_archivum.pdf) · [Descargar editable de Draw.io](backend/documentacion/Modelo%20relacional%20actualizado%20-%20Scriptorium_archivum.drawio)

El [diccionario de datos](backend/documentacion/Diccionario%20de%20datos%20actualizado%20-%20Scriptorium_archivum.pdf) describe campos, restricciones, relaciones, índices, vista, funciones, procedimientos y triggers. Incluye los dos diagramas completos. Las [migraciones SQL](backend/sql-init) definen el esquema utilizado por la API.

## Ejecutar en desarrollo

Si ya tenés **Docker Desktop, el SDK de .NET 10 y Node.js instalados**, seguí [los pasos de arranque con las herramientas instaladas](docs/ARRANQUE-CON-HERRAMIENTAS-INSTALADAS.md). Incluyen preparar el `.env`, iniciar PostgreSQL, ejecutar la API y abrir Angular, indicando desde qué carpeta ejecutar cada comando.

Se necesita Docker Desktop con motor Linux, el **SDK de .NET 10** y Node.js compatible con el Angular CLI fijado en `frontend/package-lock.json`: `^22.22.3 || ^24.15.0 || >=26.0.0`. Visual Studio o VS Code son opcionales si se utilizan las terminales. No hace falta instalar Angular globalmente. **Git es opcional**: sirve para clonar y actualizar el código, pero no se necesita para ejecutar una copia descargada como ZIP.

En Windows, Docker Desktop con WSL 2 necesita la característica **Plataforma de máquina virtual**. Si el instalador indica que falta `Virtual Machine Platform`, cerrarlo, abrir PowerShell **como administrador**, ejecutar `wsl --install --no-distribution`, esperar a que termine y reiniciar Windows. Después volver a ejecutar el instalador y abrir Docker Desktop. Antes de iniciar PostgreSQL, `docker version` debe mostrar **Client y Server**. La [guía de instalación](docs/INSTALACION-PASO-A-PASO.md) incluye los pasos y las comprobaciones.

Para descargar sin Git, abrir [el repositorio](https://github.com/Benjamin0101Ke/scriptorium-archivum), seleccionar la rama `main` y usar **Code → Download ZIP**. Extraer todo el ZIP antes de continuar. La carpeta suele llamarse `scriptorium-archivum-main`; utilizar siempre su ubicación real. Abrir una terminal dentro de su carpeta `backend` para los pasos del backend y otra dentro de `frontend` para Angular. La [guía de instalación](docs/INSTALACION-PASO-A-PASO.md) explica ambas opciones de descarga y desde qué carpeta ejecutar cada comando.

1. Copiar `backend/.env.example` como `backend/.env` si no existe un archivo privado. Completar las contrasenas y los datos de correo siguiendo los comentarios de la plantilla.
2. En `backend`, ejecutar `docker compose -f docker-compose.yml -p scriptorium-archivum up -d postgres pgadmin`. Esto inicia PostgreSQL y pgAdmin. Si la instalación ya existe con otro nombre de proyecto Compose, conservá ese nombre para utilizar sus volúmenes.
3. Seguir [la guia del backend](backend/README.md) para indicar el archivo privado y la carpeta de documentos. Ejecutar la API con el perfil `http` desde Visual Studio o con `dotnet run --launch-profile http` desde su carpeta de proyecto.
4. Comprobar `http://localhost:3000/api/carreras`.
5. Desde `frontend`, iniciar Angular:

   ```powershell
   npm.cmd ci
   npm.cmd start -- --configuration integration --host localhost --port 4300
   ```

Abrir [la aplicación local](http://localhost:4300/). `npm ci` instala las dependencias del archivo de bloqueo y `npm start` inicia Angular. El proxy reenvía `/api` al puerto 3000 de la API. Mantené abiertas las terminales de API y Angular. La guía completa explica los directorios, comandos y comprobaciones de cada paso.

Para probar desde el celular, seguir [el acceso desde el mismo Wi-Fi](docs/ARRANQUE-CON-HERRAMIENTAS-INSTALADAS.md#7-abrir-desde-el-celular-en-el-mismo-wi-fi): iniciar Angular con `--host 0.0.0.0` y abrir la IPv4 Wi-Fi de la laptop con puerto 4300. `localhost` en el celular apunta al propio teléfono. Si Angular muestra `ECONNREFUSED 127.0.0.1:3000`, revisar que la API siga ejecutándose en otra terminal.

Los **26 SQL de `backend/sql-init`** se ejecutan automáticamente, ordenados por nombre, al inicializar un volumen vacío. La [opción manual](docs/POSTGRES-Y-SQL.md) crea otro servidor y ejecuta cada SQL con `psql`. No se ejecutan ambos métodos sobre la misma base. Una base con datos requiere respaldo y aplicar solamente las actualizaciones necesarias. Los PDF y anexos se guardan en la carpeta configurada en la API; las fotos de perfil se guardan en PostgreSQL. El correo utiliza SMTP externo y sus credenciales se mantienen en el archivo privado; no se necesita Mailpit para esta instalación.

### Cuentas de práctica y primer acceso

En una base local recién creada, [la carga opcional de cuentas ficticias](docs/CUENTAS-DE-PRUEBA.md) agrega seis cuentas, una por rol, con contraseñas sencillas como `super123`, `admin123` y `docente123`. Se ejecuta manualmente y aborta si ya existen usuarios o trabajos. No cambia cuentas del servidor ni contraseñas existentes.

Si registrás tus propias cuentas, el registro público crea Lector o Estudiante. Para administrar una instalación sin cuentas de práctica, configurá [el primer Superadministrador](docs/PRIMER-ACCESO.md). Después los roles se gestionan desde la aplicación. No hay una cuenta administrativa universal creada automáticamente.

### Uso inicial

Entrá como Estudiante, completá el perfil y enviá un trabajo. El Docente asignado registra su revisión; Biblioteca verifica metadatos, ejemplar, depósito, constancia y decisión antes de publicar. Después comprobá la ficha y sus permisos de lectura y descarga en el catálogo, y los favoritos con una cuenta lectora. La [guía de uso](docs/USO-DEL-SISTEMA.md) explica también correcciones, revocación, retiro, administración y correos.

## Estructura

```text
frontend/
  src/app/core/       API, sesión, actualizaciones y transiciones
  src/app/pages/      Catálogo, favoritos, envíos y paneles por rol
  src/app/shared/     Selectores, archivos, revisiones e iconos
backend/
  APIScriptoriumArchivum/  API, permisos y publicación
  sql-init/                Esquema y migraciones
  pruebas/                 Guías y colección de Postman
  integracion/             Contrato de integración de la API
docs/
  imagenes/          Capturas con datos ficticios
  pruebas/           Evidencia de verificación local
```

## Pruebas y requisitos

La compilación y las pruebas automatizadas se documentan en [el informe de verificación](docs/PRUEBAS-20261123.md). El [contraste con los requisitos](docs/REVISION-REQUISITOS-20261123.md) distingue funcionalidad, ampliaciones solicitadas y criterios que requieren observación o participantes externos.

Un resultado local no acredita por sí solo disponibilidad de una instalación real ni usabilidad con estudiantes. Los requisitos diferidos conservan ese estado hasta ampliar formalmente su alcance.

## Documentacion

- [Instrucciones del backend](backend/README.md)
- [Instalación completa en Windows](docs/INSTALACION-PASO-A-PASO.md)
- [Crear PostgreSQL y cargar todos los SQL](docs/POSTGRES-Y-SQL.md)
- [Cuentas ficticias y contraseñas de práctica](docs/CUENTAS-DE-PRUEBA.md)
- [Primer acceso administrativo](docs/PRIMER-ACCESO.md)
- [Cómo usar la aplicación](docs/USO-DEL-SISTEMA.md)
- [Contrato de la API](backend/integracion/CONSUMIR-API.txt)
- [Respaldo y restauracion](backend/pruebas/RESPALDO.txt)
- [Diccionario y diagramas](backend/documentacion/)

## Configuración y datos privados

Se comparten código, migraciones, ejemplos de configuración sin secretos y documentación. Los `.env` reales, credenciales SMTP, copias de la base, documentos de usuarios, fotos y claves de sesiones se conservan fuera del repositorio. No se publica la configuración privada de una instalación.
