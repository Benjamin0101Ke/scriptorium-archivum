-- Cargar manualmente en una base de practica vacia. No modifica cuentas existentes.
-- Correos y claves publicas de estas cuentas ficticias: docs/CUENTAS-DE-PRUEBA.md
BEGIN;
SET LOCAL client_encoding = 'UTF8';

DO $practica$
BEGIN
    IF EXISTS (SELECT 1 FROM public.usuarios) OR EXISTS (SELECT 1 FROM public.trabajos) THEN
        RAISE EXCEPTION 'Los datos de practica requieren una base sin cuentas ni fichas';
    END IF;
END;
$practica$;

INSERT INTO public.roles(nombre) VALUES ('Biblioteca'), ('Lector')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.carreras(codigo_carrera,nombre)
VALUES ('SIS','Ingeniería en Sistemas Informáticos') ON CONFLICT DO NOTHING;

INSERT INTO public.tipos_trabajo(nombre)
VALUES ('Trabajo de grado') ON CONFLICT DO NOTHING;

INSERT INTO public.areas_tematicas(nombre)
VALUES ('Gestión documental') ON CONFLICT DO NOTHING;

WITH personas_prueba AS (
    INSERT INTO public.personas(nombres,apellidos)
    VALUES ('Superadministrador','de Prueba'), ('Administrador','de Prueba'), ('Biblioteca','de Prueba'), ('Docente','de Prueba'), ('Estudiante','de Prueba'), ('Lectura','de Prueba'), ('Ana María','Peña de Prueba')
    RETURNING id_persona, nombres
), cuentas_prueba(nombre,rol,correo,hash) AS (
    VALUES ('Superadministrador','Superadministrador','superadmin@scriptorium.test','AQAAAAIAAYagAAAAEHaj8cvEMuX01g+CRqEAGeksh9qIgEN8mUpXtMY09T9poAuu32znSy5mqpLwazLx5Q=='),
        ('Administrador','Administrador','admin@scriptorium.test','AQAAAAIAAYagAAAAEIt7TFod9euHGO1OtpYL6OD8x06Q/z1pummAaPvpOmLiJ46ZgCk3klc/OLa1sw3JSA=='),
        ('Biblioteca','Biblioteca','biblioteca@scriptorium.test','AQAAAAIAAYagAAAAEPV7OyHpvt22GNWUtT5sCDWlweUL/5LqmWgxiAYrGlKiAt1FRRBdk4viqcbhLbQl4Q=='),
        ('Docente','Docente revisor','docente@scriptorium.test','AQAAAAIAAYagAAAAEDgR6lKjdk2xro+D9Bdpy04AIjeVpXR91xT3CI47Xr6C/UTmokFUhiYYD0VxWW4POA=='),
        ('Estudiante','Estudiante','estudiante@scriptorium.test','AQAAAAIAAYagAAAAEJMhh5cIXqIpH9UYFt05TNyZBLrOFQv2Dzxgnt0JGckHnZJoFtzwQ995cEIG3u6VMA=='),
        ('Lectura','Lector','lector@scriptorium.test','AQAAAAIAAYagAAAAEN4fVmKrRHJn/k88JgbUSyl4p9RQR/cTaHjA7OJGt7Rh1UgJ0Z23MXGnrlQU45bt8Q==')
)
INSERT INTO public.usuarios(id_persona,correo_institucional,hash_contrasena,id_rol)
SELECT p.id_persona,c.correo,c.hash,r.id_rol
FROM personas_prueba p JOIN cuentas_prueba c ON c.nombre=p.nombres
JOIN public.roles r ON r.nombre=c.rol AND r.activo;

UPDATE public.usuarios
SET id_carrera=(SELECT id_carrera FROM public.carreras WHERE nombre='Ingeniería en Sistemas Informáticos' AND activa ORDER BY id_carrera LIMIT 1),
    id_docente=(SELECT id_usuario FROM public.usuarios WHERE correo_institucional='docente@scriptorium.test')
WHERE correo_institucional='estudiante@scriptorium.test';

WITH metadatos AS (
    SELECT c.id_carrera, t.id_tipo_trabajo
    FROM public.carreras c CROSS JOIN public.tipos_trabajo t
    WHERE c.nombre='Ingeniería en Sistemas Informáticos' AND t.nombre='Trabajo de grado'
), fichas_prueba AS (
    INSERT INTO public.trabajos(codigo,titulo,anio,resumen,id_carrera,id_tipo_trabajo,estado_publicacion)
    SELECT x.codigo,x.titulo,2025,x.resumen,m.id_carrera,m.id_tipo_trabajo,x.estado
    FROM metadatos m
    CROSS JOIN (VALUES
        ('QA-BORRADOR','Gestión de información','Ficha para probar carga y publicación.','Borrador'),
        ('QA-REVISION','Archivo académico','Ficha para probar el bloqueo de publicación.','En revisión')
    ) AS x(codigo,titulo,resumen,estado)
    RETURNING id_trabajo
), vinculaciones AS (
    INSERT INTO public.participaciones(id_trabajo,id_persona,calidad_participacion,orden_autoria)
    SELECT f.id_trabajo,p.id_persona,'Autor',1
    FROM fichas_prueba f CROSS JOIN public.personas p
    WHERE p.nombres='Ana María' AND p.apellidos='Peña de Prueba'
)
INSERT INTO public.trabajos_areas(id_trabajo,id_area)
SELECT f.id_trabajo,a.id_area
FROM fichas_prueba f CROSS JOIN public.areas_tematicas a
WHERE a.nombre='Gestión documental';

COMMIT;
