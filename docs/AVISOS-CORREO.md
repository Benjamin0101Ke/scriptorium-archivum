# Correos automáticos y docente a cargo

Los avisos explican lo que ocurrió con una cuenta o un trabajo. No son un chat ni conceden permisos adicionales. Biblioteca conserva la decisión de difusión y publicación.

## Qué se envía y a quién

| Acción realizada correctamente | Destinatarios |
| --- | --- |
| Crear una cuenta | La cuenta nueva recibe una bienvenida; el buzón del programa recibe el registro con nombre, correo y rol |
| Iniciar sesión con contraseña correcta | Buzón del programa, con nombre, correo, rol y hora de El Salvador |
| Cerrar sesión | Se registra en la bitácora, sin otro correo |
| Asignar o retirar el docente a cargo | Alumno y nuevo docente, si corresponde |
| Enviar un trabajo con PDF | Alumno, su docente asignado y las cuentas habilitadas de Biblioteca |
| Biblioteca corrige los datos del trabajo | Alumno/autores con cuenta y sus docentes asignados |
| Biblioteca reemplaza el PDF o asocia una referencia | Alumno/autores con cuenta y sus docentes asignados; se aclara que el nuevo ejemplar requiere revisión |
| Biblioteca guarda controles | Alumno/autores con cuenta y sus docentes asignados |
| Biblioteca registra una nueva decisión | Los mismos destinatarios; incluye resultado y motivo |
| Biblioteca publica | Los mismos destinatarios; incluye título, tipo y estado |
| Biblioteca retira una publicación | Los mismos destinatarios; incluye el motivo |
| Se adjunta material complementario | Alumno, docente y, si lo adjuntó el alumno, Biblioteca |
| Biblioteca habilita un archivo o agrega, habilita o elimina un enlace | Alumno/autores con cuenta y sus docentes asignados |

Los destinatarios se eligen entre las cuentas habilitadas con el rol correspondiente al registrar cada evento. Si un alumno todavía no tiene docente asignado, Biblioteca y el alumno reciben sus correos igualmente. No se avisa a docentes ajenos al trabajo. Cada destinatario recibe un mensaje separado.

Guardar controles conservando la decisión existente se anuncia como actualización de revisión, no como otra aprobación. Las consultas de fichas y las visitas a la página no generan correos. Una operación rechazada tampoco crea un aviso de éxito.

## Asignar el docente

1. Ingresá como Administrador.
2. Abrí **Roles** y buscá al alumno.
3. Su cuenta debe estar habilitada y tener rol **Estudiante**.
4. En **Docente a cargo**, elegí una cuenta habilitada de **Docente revisor**.
5. Pulsá **Guardar docente**.
6. Los próximos eventos del trabajo llegarán al docente elegido. La asignación se guarda en `usuarios.id_docente`.

Cambiar esa asignación no vuelve a enviar el historial anterior. La asignación permite revisar las entregas de sus alumnos, pero no concede permiso de publicación. Las nuevas revisiones docentes se guardan en `revisiones`.

## Registro y entrega

- `bitacora`: conserva registro de cuenta, inicio/cierre de sesión, asignaciones y actuaciones sobre el trabajo.
- `notificaciones`: conserva los avisos de trabajos para sus destinatarios internos.
- `correos_eventos`: guarda los avisos pendientes, el destinatario, el estado, los intentos y la fecha de entrega al servidor de correo.
- **Roles → Consultar actividad**: últimas 200 actuaciones.
- **Roles → Actualizar correos**: últimos 100 correos operativos, solo para Administración.

La acción y su aviso se guardan en la misma transacción de PostgreSQL. Si falla SMTP, el trabajo sigue guardado y el aviso queda pendiente. Los reintentos son automáticos, con esperas crecientes y un máximo de cinco intentos. La cola persistida permanece al reiniciar la API o el contenedor de PostgreSQL. Las reservas abandonadas por una interrupción vuelven a procesarse al vencer un minuto.

**Enviado** significa que SMTP aceptó el mensaje: no garantiza que Gmail lo coloque en la bandeja principal. Revisá también Spam. Si SMTP acepta un mensaje justo antes de una interrupción y no alcanza a confirmarse en PostgreSQL, el reintento podría producir un duplicado. El sistema prioriza conservar el aviso.

Solo se registran accesos exitosos y cierres de sesión explícitos. No es un registro de todas las páginas visitadas ni de intentos fallidos de contraseña. Expirar una cookie o cerrar la ventana no equivale a pulsar «Salir».

## Diseño del correo y recuperación

La plantilla lleva el logo real del proyecto incrustado en el mensaje, los colores del repositorio, encabezado y pie institucional. Incluye una versión de texto para clientes que no muestran HTML. El código de recuperación se presenta en un recuadro, vence en diez minutos y solo puede usarse una vez.

Los códigos no se copian al buzón del programa, a la cola de avisos ni a la bitácora. La recuperación mantiene el código protegido en su tabla específica. La cola temporal de recuperación es independiente de la cola durable de avisos: si se interrumpe antes de enviarlo, solicitá un código nuevo una vez permitido el reenvío.

![Ejemplo visual con un código ficticio](evidencia/correo-recuperacion-ejemplo.png)

## Configuración privada y ejecución local

PostgreSQL y pgAdmin se inician con Compose. La API se ejecuta desde Visual Studio o con `dotnet run`, y lee el archivo privado indicado mediante `ArchivoEntorno`. La [instalación paso a paso](INSTALACION-PASO-A-PASO.md) explica el arranque en localhost.

Preparar `backend/.env` a partir de `.env.example` y completar sus campos sin publicar el archivo real:

| Campo | Uso |
| --- | --- |
| `SMTP_HABILITADO` | `true` activa el envío; `false` permite ejecutar la API sin enviarlo |
| `SMTP_HOST` | Servidor SMTP; para Gmail, `smtp.gmail.com` |
| `SMTP_PORT` | Puerto del servidor; para Gmail, `587` |
| `SMTP_TLS` | `true` para la conexión SMTP con credenciales |
| `SMTP_FROM` | Dirección del remitente |
| `SMTP_USER` | Cuenta que se autentica en el servidor |
| `SMTP_PASSWORD` | Contraseña de aplicación del correo |
| `SMTP_AVISOS` | Buzón de registros y accesos; vacío utiliza `SMTP_FROM` |
| `SMTP_AVISOS_ACCESO` | Activa o desactiva los avisos de inicio de sesión correcto |

La API local se conecta al servidor SMTP configurado para entregar mensajes. Las credenciales no se colocan en Angular ni se envían al navegador. Los destinatarios ficticios terminados en `.test` o `.invalid` se omiten con SMTP externo y no permiten comprobar recepción real. Un acceso de una cuenta ficticia puede generar un aviso al buzón real del programa si los avisos de acceso están activos.

Después de cambiar el archivo privado, detener y volver a iniciar la API desde Visual Studio o, en su carpeta de proyecto:

```powershell
dotnet run --launch-profile http
```

No iniciar otra API si la anterior sigue usando el puerto 3000. Cambiar estos campos no requiere reconstruir un contenedor de API.

## Base nueva o existente

En una base nueva, los SQL de `backend/sql-init` crean la estructura al inicializar un volumen vacío. Para una base existente, realizar un respaldo, pausar las escrituras y aplicar únicamente los SQL pendientes en orden de número y nombre. La [guía del backend](../backend/README.md) describe esta distinción.

Los avisos comienzan con las operaciones nuevas; no se generan mensajes retrospectivos para todos los usuarios y trabajos. La configuración `configuracion_correo_bitacora` controla una copia institucional adicional de bitácora; no guarda las credenciales SMTP y está deshabilitada al crear la base.

## Comprobar el envío

1. Habilitar SMTP y utilizar una cuenta con un buzón real controlado.
2. Registrar la cuenta, cerrar sesión y volver a ingresar. Revisar el buzón de la cuenta y el buzón del programa según la acción.
3. Asignar un docente y completar un envío con cuentas de prueba autorizadas. Comprobar los destinatarios del evento en Administración.
4. Consultar los estados de correo y su historial de intentos. **Enviado** confirma la aceptación del servidor SMTP; la recepción se comprueba en el buzón, incluido Spam.
5. Solicitar recuperación y comprobar que el código llega únicamente a la cuenta solicitante. Utilizarlo dentro de los diez minutos y verificar que no se reutiliza.

No copiar contraseñas, códigos reales, cookies ni mensajes privados a la documentación. Para probar fallos y reintentos, utilizar una instalación aislada y conservar el historial de cada ciclo. Un reenvío autorizado abre otro ciclo; no borra los intentos anteriores.
