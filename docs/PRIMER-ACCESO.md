# Primer acceso administrativo

Una instalación nueva no trae contraseñas administrativas universales. Podés elegir las [cuentas ficticias de práctica](CUENTAS-DE-PRUEBA.md) antes de crear usuarios, o registrar una cuenta propia y habilitar el primer Superadministrador como se explica aquí.

## Registrar la cuenta

Iniciá la API y Angular, entrá a `http://localhost:4300/ingresar`, elegí **Crear cuenta** y registrá tus datos y contraseña. Sin carrera, el rol inicial es Lector; con carrera es Estudiante. El registro público no permite asignarse privilegios administrativos.

## Habilitar el primer Superadministrador

Esta operación requiere administrar la base y se usa solo si todavía no existe un Superadministrador habilitado. En pgAdmin, abrí **Query Tool** de la base de esta instalación. Sustituí el correo del ejemplo por el que acabás de registrar y ejecutá el bloque completo:

```sql
BEGIN;
LOCK TABLE public.usuarios IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE primer_admin ON COMMIT DROP AS
SELECT id_usuario FROM public.usuarios
WHERE lower(correo_institucional) = lower('tu-correo-registrado@example.invalid')
  AND estado = 'Habilitada';

DO $inicio$
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.usuarios u JOIN public.roles r USING (id_rol)
        WHERE r.nombre='Superadministrador' AND u.estado='Habilitada' AND r.activo
    ) THEN
        RAISE EXCEPTION 'Ya existe un Superadministrador habilitado';
    END IF;
    IF (SELECT count(*) FROM primer_admin) <> 1 THEN
        RAISE EXCEPTION 'Debe existir una unica cuenta habilitada con ese correo';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.roles WHERE nombre='Superadministrador' AND activo) THEN
        RAISE EXCEPTION 'Falta el rol activo requerido';
    END IF;
END;
$inicio$;

UPDATE public.usuarios
SET id_rol=(SELECT id_rol FROM public.roles WHERE nombre='Superadministrador' AND activo),
    version_rol=version_rol+1
WHERE id_usuario IN (SELECT id_usuario FROM primer_admin);

INSERT INTO public.bitacora(id_usuario_actor,operacion,tabla_afectada,registro_afectado,detalle)
SELECT id_usuario,'INICIALIZAR_SUPERADMIN','usuarios',id_usuario::text,
       'Primer acceso administrativo configurado por el responsable de la instalacion'
FROM primer_admin;
COMMIT;
```

El bloque no cambia la contraseña. Comprueba que haya una única cuenta seleccionada, se niega a funcionar si ya existe un Superadministrador habilitado y registra la operación. Si Query Tool queda en una transacción abortada, ejecutá `ROLLBACK;` antes de continuar.

Volvé a iniciar sesión: el cambio de versión del rol invalida la sesión anterior. Para las cuentas siguientes usá Administración. El Administrador tiene límites sobre cuentas privilegiadas; el Superadministrador puede gestionar también los roles superiores. El panel no permite que un usuario cambie su propio rol.
