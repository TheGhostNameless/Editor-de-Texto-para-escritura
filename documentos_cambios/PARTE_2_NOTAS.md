# Yruama — Parte 2 de la demo

Esta entrega amplía la base SQLite existente sin reemplazar el esquema inicial.

## Incluye
- Sistema de migraciones numeradas mediante `schema_meta.version`.
- Migración `002_writing_stats.sql`.
- Columna `documents.word_count`, con recálculo inicial de documentos existentes.
- Tabla `writing_log` para acumular palabras añadidas por proyecto y día.
- Tabla `settings` y meta inicial de 500 palabras diarias por proyecto.
- Conteo de palabras al guardar y registro del crecimiento neto para evitar duplicados por autoguardado.
- Creación automática de la meta diaria al crear proyectos nuevos.

## Archivos principales modificados
- `src/core/db/database.ts`
- `src/core/db/migrations/002_writing_stats.sql` (nuevo)
- `src/core/services/documents.ts`
- `src/core/services/workspace.ts`
- `src/core/api.ts`
- `src/UI/App.tsx`

## Aplicación
1. Haz una copia de seguridad de tu carpeta del proyecto.
2. Extrae la carpeta `src` de este ZIP sobre la carpeta `src` actual y permite combinar/reemplazar archivos.
3. No borres `mi-app.db`: al iniciar, la aplicación detectará la versión 1 y aplicará la migración 002 automáticamente.
4. Ejecuta `npm run typecheck` y después `npm start`.

La migración es transaccional. Si falla, SQLite revierte sus cambios y no avanza `schema_meta.version`.

## Prueba manual
1. Abre un documento existente y escribe varias palabras.
2. Espera a que aparezca «Guardado».
3. Cierra y vuelve a abrir la aplicación: el contenido debe conservarse.
4. Vuelve a editar el mismo texto sin añadir palabras: no debe duplicar el registro diario.
5. Añade palabras nuevas y guarda: `documents.word_count` y `writing_log` deben aumentar.

El registro diario contabiliza el crecimiento neto del documento entre guardados. Todavía no incluye la pantalla de Metas ni la consulta visual de estadísticas; eso corresponde a la siguiente capa de servicios/interfaz.
