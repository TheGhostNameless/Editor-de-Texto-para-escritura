# Yruama — UX-00: Estructura y limpieza

## Alcance realizado

- Se extrajo el árbol lateral de `App.tsx` a `src/UI/components/LibrarySidebar.tsx`.
- `App.tsx` conserva el estado y las operaciones de aplicación; el nuevo componente recibe datos y callbacks mediante props.
- Se crearon las carpetas previstas para la evolución de la interfaz: `components`, `services`, `theme`, `shell`, `layout` y `hooks` (las carpetas aún vacías contienen `.gitkeep`).
- Se dividió el antiguo `src/UI/styles/global.css` en estilos globales y estilos junto a su módulo:
  - `styles/tokens.css`: variables existentes, sin alterar sus valores.
  - `styles/base.css`: reset y estilos globales básicos.
  - `shell/App.css`: estructura principal y modo enfoque.
  - `components/LibrarySidebar.css`: árbol lateral, lista de documentos y menús asociados.
  - `pages/WorldPage.css`, `HistoryPanel.css`, `DocumentEditor.css` y `SRSPage.css`: estilos de sus respectivas vistas.
- Cada módulo importa su propio CSS; `main.tsx` carga únicamente los estilos globales.
- Se eliminó `src/index.css`, que no tenía referencias de importación.
- Se eliminó `src/renderer/`, que solo contenía carpetas de preparación y archivos `.gitkeep`. Se conserva `src/renderer.ts`, porque es el punto de entrada del renderer configurado en Vite.
- Se actualizó `BIBLIOTECA_MENU_AVANCE.md` y el snapshot `estructura_src.txt`.

## Compatibilidad y alcance

- No se añadieron dependencias.
- No se modificó SQLite, las migraciones, IPC ni los contratos de `window.api`.
- Se conservaron las operaciones y los textos existentes de la barra lateral.
- No se cambió intencionalmente el diseño visual; las reglas CSS existentes se trasladaron a archivos separados.
- No se implementaron todavía los componentes de UX-03 ni se sustituyeron `prompt`/`confirm`; eso corresponde a UX-01 y UX-03.

## Validaciones realizadas

- Transpilación sintáctica de los archivos TS/TSX de `src/UI`: correcta.
- Comprobación de las importaciones locales de `src/UI`: correcta.
- Comprobación de balance de llaves en los 9 archivos CSS: correcta.

## Validaciones pendientes

No fue posible ejecutar `npm run typecheck`, `npm run lint` ni `npm start` en este entorno porque el ZIP no incluye `node_modules` y `npm ci --ignore-scripts --no-audit --no-fund` agotó el tiempo de espera en dos intentos. Se intentó `tsc --noEmit`, pero el resultado no es concluyente: faltan las dependencias y sus declaraciones de tipos. Por tanto, esta entrega **no se declara compilada ni probada visualmente**.

## Aplicación de los cambios

1. Haz una copia de seguridad del proyecto actual.
2. Extrae los archivos de este ZIP conservando sus rutas relativas y combina/reemplaza los archivos existentes.
3. El ZIP contiene solo archivos nuevos o modificados. Elimina manualmente estos elementos obsoletos del proyecto:
   - `src/UI/styles/global.css`
   - `src/index.css`
   - `src/renderer/` (solo el esqueleto `.gitkeep`; no elimines `src/renderer.ts`).
4. Ejecuta:

   ```powershell
   npm ci
   npm run typecheck
   npm run lint
   npm start
   ```

5. Comprueba que la barra lateral conserva el selector de proyectos, la creación/eliminación de proyectos, el árbol de Biblioteca, la lista de documentos y sus menús.

Si aparece un error, conserva el mensaje completo y los archivos de esta entrega para corregirlo sobre la misma base.
