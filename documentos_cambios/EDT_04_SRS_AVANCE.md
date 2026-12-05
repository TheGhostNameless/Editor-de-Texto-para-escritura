# Yruama — EDT-04 SRS (avance inicial)

Esta entrega inicia la fase SRS sobre la versión con HTML/CSS e importación/exportación.

## Incluido

- Nueva sección **SRS**, visible cuando el proyecto usa la plantilla `srs`.
- Matriz de requisitos funcionales y no funcionales.
- Alta, edición y eliminación de requisitos.
- Campos estructurados: descripción, prioridad, estado, categoría, criterios de aceptación y fuente.
- Identificadores automáticos `RF-001`, `RF-002`, `RNF-001`, etc., generados mediante `type_counters` dentro de una transacción SQLite.
- Búsqueda y filtros por tipo.
- Resumen de cantidades y estados.
- Índice generado a partir de los requisitos existentes, con opción de copiar Markdown o crear un documento de índice.

## Persistencia

Los requisitos reutilizan `entities`, `entity_types` y `type_counters` de la plantilla SRS. No se añade una tabla nueva ni una migración: los datos se guardan en `entities.data` como JSON y el identificador se guarda en `entities.code`.

## Pendiente para completar EDT-04

- Bloque de requisito nativo dentro de TipTap, editable como componente estructurado.
- Tablas de trazabilidad entre requisitos, casos de uso, actores y pruebas.
- Relaciones de dependencia y verificación usando `links`.
- Generación de índice con enlaces internos y numeración de secciones.
- Exportación SRS con formato de especificación y plantillas IEEE/ISO configurables.
- Validación de campos obligatorios y reglas de consistencia.

## Prueba sugerida

1. Crear un proyecto nuevo con plantilla `srs`.
2. Abrir la sección **SRS**.
3. Crear varios requisitos funcionales y no funcionales.
4. Comprobar que se asignen códigos RF/RNF consecutivos.
5. Editar y eliminar un requisito.
6. Copiar el índice y crear el documento de índice.
7. Cerrar y volver a abrir la aplicación para comprobar persistencia.

## Validación

El código se integró y se revisó estáticamente. No se pudo completar `npm ci` en este entorno, por lo que esta entrega aún requiere `npm install` y `npm run typecheck` en el equipo del usuario, además de una prueba de ejecución con Electron.
