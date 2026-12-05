# Yruama — Parte 3 (avance inicial)

Esta entrega continúa sobre la Parte 2 y conserva sus migraciones y estadísticas.

## Cambios incluidos

### Gestión de proyectos
- Menú desplegable en el nombre del proyecto.
- Cambio entre proyectos existentes.
- Creación de proyectos con plantilla Historia, SRS o En blanco.
- Eliminación de proyecto con confirmación explícita.
- Al eliminar el último proyecto, se crea uno nuevo en blanco para que la aplicación no quede sin espacio de trabajo.
- El borrado elimina primero las entidades y después sus tipos/conexiones para respetar las claves foráneas.

### Editor
- Botón **Guardar** para guardar manualmente el documento actual.
- Se conserva el autoguardado de 800 ms.
- El estado indica si está guardando, guardado o si ocurrió un error.

### El mundo — primera iteración
- Nueva sección para consultar entidades por tipo.
- Alta, renombrado y eliminación de entidades.
- Asociación opcional de una entidad con otra entidad superior.
- Migración 003: `entity_types.parent_type_id` y `entities.parent_id`, con índices.
- Al guardar un documento, se reconstruye la tabla `mentions` buscando referencias escritas como `@Nombre de entidad`.

## Migración de base de datos

La base existente pasa de la versión 2 a la 3 automáticamente al iniciar. No se debe borrar `mi-app.db`.

## Pendiente para completar EDT-02

- Autocompletado interactivo al escribir `@` dentro del editor.
- Panel de perfil de entidad con formularios generados desde `fields_schema`.
- Editor visual para definir tipos y su jerarquía (`parent_type_id`).
- Vista de conexiones entre entidades y panel contextual desde una mención.
- Pruebas completas desde Electron con la base de datos real del usuario.

## Prueba sugerida

1. Ejecutar `npm start` y comprobar que la migración no genera errores.
2. Abrir el menú del proyecto, crear otro proyecto y alternar entre ambos.
3. Eliminar el proyecto de prueba y comprobar que pide confirmación.
4. Escribir en un documento y pulsar **Guardar** antes de esperar al autoguardado.
5. En **El mundo**, crear una entidad, escribir `@Nombre` en un documento y guardarlo.

La validación SQLite de las migraciones 1→2→3 y del orden de borrado se realizó en una base temporal. La ejecución dentro de Electron queda pendiente de probar en el equipo del usuario.
