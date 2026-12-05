# Acciones individuales de documentos

Se añadieron opciones al menú contextual de cada documento de la barra lateral:

- **Cambiar nombre**: solicita el nuevo nombre, lo guarda en SQLite y actualiza el título visible y el editor abierto.
- **Eliminar documento**: solicita confirmación antes de borrar el documento. SQLite elimina también sus versiones y menciones mediante las relaciones `ON DELETE CASCADE`; las entidades vinculadas al documento conservan su información y quedan sin documento asociado cuando corresponde por `ON DELETE SET NULL`.
- Si se elimina el documento activo, se abre el siguiente. Si era el último, se crea automáticamente un documento vacío para que el proyecto no quede sin editor.

La API nueva está disponible mediante `window.api.renameDocument(id, title)` y `window.api.deleteDocument(id)`, con sus manejadores IPC y servicios SQLite correspondientes.

## Instalación

Reemplaza la carpeta `src` de tu proyecto con la incluida en este ZIP. Conserva `package.json`, configuración de Electron Forge/Vite y tu base de datos. No se agregó ninguna dependencia ni migración nueva.

## Prueba manual

1. Abre un proyecto con varios documentos.
2. Pasa el cursor sobre un documento y abre el botón `⋯`.
3. Cambia su nombre y comprueba que se actualice tanto en la lista como en el encabezado si está abierto.
4. Elimina un documento no activo y comprueba que los demás sigan disponibles.
5. Elimina el documento activo y comprueba que se abra otro.
6. Elimina el último documento y comprueba que se cree uno vacío.
7. Abre el historial de un documento antes de eliminarlo y comprueba que las versiones desaparezcan junto con él.
