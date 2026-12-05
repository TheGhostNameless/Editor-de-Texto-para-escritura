# Yruama — Biblioteca: menú jerárquico (avance)

## Incluido
- Navegación lateral en árbol: Biblioteca → proyecto.
- Historias → Capítulos.
- El mundo → Personajes → Especies.
- El mundo → Glosario → Poderes y reglas.
- Lugares, Grupos, Eventos y Conexiones (grafo).
- Documentos como sección independiente.
- Expandir/contraer ramas y resaltar la sección seleccionada.
- Las categorías de El mundo abren la vista de entidades filtrada por tipo cuando ese tipo existe en el proyecto.
- Conexiones muestra una pantalla de preparación; el grafo real aún no está implementado.

## Límites de este avance
- Capítulos todavía reutiliza la lista de documentos; aún no hay entidad/categoría de capítulo independiente.
- Especies y Poderes y reglas dependen de que existan tipos con esos nombres en la plantilla. Si no existen, la vista muestra los tipos disponibles sin filtrar.
- No se ha implementado aún el grafo ni las fichas completas de entidades.

## Prueba
1. Reemplaza la carpeta `src` por la de este ZIP (o aplica los cambios de `App.tsx`, `components/LibrarySidebar.tsx` y los estilos locales de `UI/components` y `UI/pages`).
2. Conserva `mi-app.db`.
3. Ejecuta `npm run typecheck` y después `npm start`.
4. Comprueba expandir/contraer ramas y abrir cada categoría.

No se han añadido dependencias ni migraciones.
