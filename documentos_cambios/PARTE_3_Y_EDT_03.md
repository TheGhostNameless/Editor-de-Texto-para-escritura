# Yruama — Inicio de EDT-03 «Historial»

Esta entrega parte del avance de la Parte 3 compartido anteriormente. No declara terminadas EDT-01, DB-01 ni EDT-02: las tres conservan tareas pendientes de implementación y validación.

## EDT-03 incluido en este avance

- Migración 004 para garantizar la tabla `document_versions` e índice de consulta. Es compatible con instalaciones donde la tabla ya existe desde el esquema inicial.
- Servicio para crear, listar, consultar y restaurar versiones.
- Los puntos de restauración guardan el contenido actual antes de sustituirlo.
- Restaurar recalcula `word_count` y reconstruye las menciones del documento.
- Botón «Guardar versión» para crear una versión manual desde el editor.
- Panel de historial con fecha, etiqueta, comparación textual básica y restauración confirmada.
- Exportación del contenido actual como `.txt`, `.md` o `.json`.

## Comportamiento y límites de esta iteración

- El autoguardado normal no crea versiones para evitar llenar el historial con cada pausa de escritura.
- «Guardar versión» primero guarda los cambios pendientes y después registra el snapshot.
- La comparación actual es textual y por líneas; todavía no es un diff sofisticado de bloques TipTap.
- `.md` exporta texto plano con saltos de párrafo; no conserva aún negritas, enlaces, listas ni encabezados como sintaxis Markdown.
- No hay todavía política de retención ni eliminación manual de versiones.
- El historial es por documento y se elimina en cascada si se elimina ese documento.

## Instalación

1. Haz una copia de seguridad de la carpeta del proyecto y de `mi-app.db`.
2. Extrae el ZIP y reemplaza la carpeta `src` por la incluida.
3. No borres la base de datos. La migración 004 se aplica automáticamente al iniciar.
4. Ejecuta `npm start`.
5. Abre un documento, escribe algo, pulsa «Guardar versión», modifica el texto y vuelve a guardar una versión.
6. Abre «Historial», selecciona la versión anterior, revisa la comparación y prueba restaurar.
7. Prueba cada formato desde «Exportar».

## Validación

Se revisó la integración de tipos, IPC, preload y servicios en el código fuente. No se afirma una compilación completa de Electron ni una prueba en la base real: el ZIP de trabajo no incluye `package.json`, dependencias ni la base de datos del equipo del usuario. Es necesario ejecutar las pruebas anteriores en su entorno.

## Pendiente de desarrollo global

- EDT-01 «Página»: completar y verificar herramientas de edición.
- DB-01: validar `word_count` y `writing_log` en uso real.
- EDT-02 «Mundo»: autocompletado `@`, perfiles dinámicos, edición de tipos, conexiones y panel contextual.
- EDT-03 «Historial»: diff estructural de TipTap, versiones automáticas configurables, eliminar/etiquetar versiones y exportación Markdown enriquecida.
