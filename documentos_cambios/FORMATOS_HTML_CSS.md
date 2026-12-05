# Yruama — HTML, CSS e importación/exportación

## Funciones añadidas

- Panel HTML/CSS por documento, con fuente, tamaño, color, fondo, interlineado y ancho de texto.
- Campo de CSS personalizado limitado al contenido del documento.
- Visualización y copia del HTML generado, además de una vista previa aislada.
- Preferencias visuales persistidas por documento en `localStorage`; no alteran el JSON del contenido.
- Importación de `.docx` y `.odt` mediante selector de archivos nativo.
- Exportación a `.docx`, `.odt`, `.pdf`, `.md`, `.html` y `.txt`.
- Exportación a PDF mediante `webContents.printToPDF` y hoja de estilos de impresión.
- No se agregaron dependencias externas ni migraciones SQLite.

## Alcance de compatibilidad actual

La importación/exportación inicial conserva texto, párrafos, títulos y formato básico (negrita, cursiva y subrayado). Los documentos complejos pueden requerir revisión. En esta primera iteración:

- Las imágenes incrustadas y tablas complejas no se conservan todavía como elementos editables.
- Los estilos avanzados de Word/Writer, encabezados, pies de página, notas, columnas, índices y objetos OLE no están implementados.
- La exportación DOCX/ODT es un generador OOXML/ODF básico, no una reproducción completa de LibreOffice Writer.
- El CSS es una capa de presentación separada; el contenido JSON de TipTap continúa siendo la fuente principal y no se modifica al exportar.
- Los estilos personalizados se guardan localmente por documento en el perfil de la aplicación, no dentro de SQLite ni en el archivo JSON.

## Prueba recomendada

1. Ejecutar `npm start`.
2. Abrir HTML / CSS y cambiar fuente, tamaño, interlineado y fondo.
3. Escribir texto con títulos, negrita, cursiva y subrayado.
4. Verificar HTML generado y vista previa.
5. Exportar a cada formato y abrir los archivos con LibreOffice Writer o un navegador.
6. Importar un `.docx` y un `.odt` sencillos, comprobar el contenido y guardar.
7. Cerrar y volver a abrir el documento para comprobar que el contenido y los estilos locales siguen disponibles.
