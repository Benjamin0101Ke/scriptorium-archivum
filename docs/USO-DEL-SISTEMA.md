# Cómo usar Scriptorium Archivum

Completá [la instalación](INSTALACION-PASO-A-PASO.md) y abrí `http://localhost:4300/`. Para practicar podés utilizar las [seis cuentas ficticias](CUENTAS-DE-PRUEBA.md). El catálogo se consulta sin cuenta; los favoritos y los espacios de gestión requieren sesión.

## Cuenta y perfil

En **Iniciar sesión**, ingresá con tu correo y contraseña o elegí **Crear cuenta**. El registro con carrera crea Estudiante; sin carrera crea Lector. El plan debe pertenecer a la carrera elegida.

Desde el menú de cuenta, abrí **Mi perfil** para cambiar nombre visible, avatar, tema, carrera, plan o foto. Una cuenta Lector que selecciona carrera puede pasar a Estudiante según la validación del backend. La foto admite JPG/PNG de hasta 2 MB y se guarda en PostgreSQL.

Para cambiar la contraseña desde el perfil, indicá la actual y confirmá la nueva. El registro y la recuperación exigen entre 8 y 512 caracteres; el indicador de fortaleza también presenta recomendaciones. Si olvidaste la clave, solicitá un código por correo: dura diez minutos, es de un solo uso y tiene límites de envío e intentos. La recuperación requiere SMTP habilitado. PostgreSQL conserva hashes de contraseñas, no sus valores originales.

## Catálogo y favoritos

Usá la búsqueda y los filtros por autor, departamento, carrera, área temática, año y tipo. Abrí una ficha para consultar sus metadatos y recursos habilitados.

Mostrar ficha, leer PDF y descargarlo son permisos independientes. Puede existir una ficha pública sin lectura o descarga. Un enlace externo abre otro sitio: el repositorio no controla lo que ese sitio permita hacer.

Con sesión iniciada, marcá un trabajo como favorito y consultalo desde **Favoritos**. Las estrellas cuentan favoritos activos; no representan puntuaciones de una a cinco. Desmarcar conserva el registro inactivo sin sumarlo al contador.

## Enviar un trabajo

1. Completá tu carrera en el perfil. La API utiliza la carrera de tu cuenta.
2. Entrá en **Mis envíos** o en el acceso para agregar un proyecto y completá los metadatos solicitados.
3. Para un documento principal, elegí un PDF válido. El máximo es 6 GB; los archivos mayores de 8 MB se transfieren por partes. Ese máximo no garantiza que cualquier equipo o conexión pueda completar una carga de ese tamaño.
4. Para **Proyecto de software**, indicá el enlace HTTPS del formulario; este flujo no exige adjuntar PDF.
5. Enviá y comprobá que aparezca en revisión. Subir un archivo no lo publica automáticamente.

Los controles de complementos permiten adjuntar otros archivos, que se descargan en su formato original. Su habilitación y acceso dependen de los permisos. Cada entrega admite como máximo un recurso principal PDF o REF_UES; esa restricción no limita los enlaces complementarios.

## Asignación y revisión docente

Administración asigna un Docente revisor a la cuenta Estudiante. El docente consulta en su panel los trabajos de los estudiantes asignados, con búsqueda, filtros, recurso actual e historial.

Para registrar una revisión elige **Conforme** o **Requiere cambios** y escribe observaciones de entre 10 y 5000 caracteres. Si cambió la versión o la asignación, debe recargar antes de guardar. Las observaciones quedan relacionadas con la entrega revisada. Los trabajos publicados o retirados permiten consultar el historial, pero no registrar otra revisión docente en ese estado.

**Conforme** no equivale a publicación: Biblioteca todavía debe completar sus controles.

## Biblioteca: revisar y publicar

Seleccioná una ficha desde la lista y completá sus etapas:

1. Revisá título, autores, carrera, tipo, año, resumen y áreas correspondientes.
2. Comprobá el recurso de la versión actual. Registrá la referencia de conformidad y tu verificación. La referencia textual del depósito UES no prueba que esté verificado: la verificación registra responsable y fecha.
3. Registrá la **constancia de autorización** con referencia, otorgantes, fecha, vencimiento si corresponde y estado. Los otorgantes son quienes conceden la autorización; pueden ser distintos de quien la registra o del docente. Una entrega puede conservar varias autorizaciones históricas, pero solo una puede estar Activa.
4. Indicá las **operaciones concedidas** por la constancia: difusión de ficha, lectura y descarga. Los **permisos habilitados** indican qué se ofrecerá para esa entrega. Habilitar una operación no sustituye la concesión que debe respaldarla. No hay que marcar todas por obligación.
5. Registrá la **decisión de Biblioteca**, con resultado y motivo aplicables al ejemplar actual. Una decisión favorable no reemplaza los otros controles.
6. Pulsá **Guardar controles** antes de pasar a la comprobación de publicación.
7. En **Revisar y publicar**, atendé los bloqueos pendientes. Si se cumplen todos los controles requeridos, publicá y verificá la ficha en el catálogo público.

Las referencias y motivos deben corresponder al procedimiento de la institución: no existen correlativos universales que deban copiarse de un ejemplo. El responsable de una verificación o decisión es la cuenta que la realiza.

## Correcciones, revocación y retiro

Si el envío está **En revisión** y hay cambios solicitados por el docente, decisión desfavorable o constancia revocada, el autor puede presentar una versión corregida desde **Mis envíos**. La disponibilidad depende del estado que devuelve la API.

La corrección conserva la versión anterior y su historial, crea una entrega nueva y exige verificarla nuevamente. No hereda automáticamente la autorización ni los permisos de publicación anteriores. Si la versión cambió mientras editabas, recargá antes de enviar.

**Revocar** cambia una constancia ya registrada y suspende la difusión correspondiente; no borra el PDF ni crea una autorización que no existía. Para revocar debe existir la constancia identificada por su referencia y otorgantes. **Retirar** es una operación distinta de Biblioteca: quita el trabajo de la consulta pública y conserva su registro.

## Administración y correos

El Administrador busca cuentas, corrige perfiles, asigna docentes y gestiona roles permitidos y habilitación. El Superadministrador accede a todos los espacios y puede gestionar también los privilegios superiores. Para una instalación sin cuentas de práctica se necesita [configurar el primer acceso administrativo](PRIMER-ACCESO.md).

Los avisos se consultan desde los controles de correos de Administración. `correos_eventos` conserva mensajes y estados; `correos_intentos` conserva intentos y ciclos. Un aviso Fallido puede solicitar otro ciclo de reenvío. **Enviado** significa aceptado por SMTP, no leído por la persona.

Con `SMTP_HABILITADO=false` se conservan los registros pendientes, pero no se prueba entrega. Al habilitar el transporte se pueden procesar mensajes ya en cola. Las copias institucionales requieren además configurar `configuracion_correo_bitacora`; esa tabla no guarda la contraseña SMTP.

## Práctica sugerida

Entrá como estudiante ficticio, enviá un PDF, revisalo como Docente, completá sus controles como Biblioteca y publicalo. Después comprobá ficha pública, lectura y descarga según sus permisos. Guardá y quitá un favorito con Lector. Probá cambios y una nueva versión en otro envío que permanezca En revisión. Usá datos ficticios y SMTP deshabilitado si no se autorizó correo real.
