# Cesta · notas para seguir trabajando

App HTML autocontenida (sin CDN) en español. Estilo de la casa: navy/ámbar, Oswald solo para cifras + IBM Plex Sans (embebidas en base64). Modo claro por defecto, oscuro opcional. No poner nombres de persona en el código, en la consola ni en lo que se genera. El repositorio es público: nada de datos personales.

## Estructura
- `src/*.js` + `src/styles.css`, concatenados por `build.py` en este orden: catalog, core, ui, pages, actions, home, extra, sync, ai, boot.
  - `catalog.js`: pasillos (`CATS`) y catálogo de ~450 productos con emoji, sinónimos, unidad y subgrupo (líneas `# Subgrupo`).
  - `core.js`: estado, interpretar lo escrito (`parseOne`, `findProduct`), historial y predicciones («suele tocar»), precios.
  - `pages.js`: Lista, Modo súper, Despensa, Menú, Gastos, Ajustes y bienvenida. `actions.js`: acciones y hojas de edición.
  - `home.js`: Inicio (panel), análisis (`insights`, `priceMoves`, `storeCompare`), presupuesto (`set.budget`), ficha de producto, resumen del mes en historias (`storySlides`), celebración al terminar, reparto de la lista en pareja (`item.as`) y datos de ejemplo (`makeDemo`, `S.demo`: no se sincronizan).
  - `sync.js`: sincronización e invitación por enlace. `ai.js`: IA (apuntar, fotos, ticket, menú, receta paso a paso y asistente conversacional con herramientas: `CHAT_TOOLS`/`chatExec`).
- Explorador por pasillos (`browseSheet`) y búsqueda de productos reales con marca y foto en Open Food Facts (`offSearch`: `es.openfoodfacts.org/cgi/search.pl` y, si falla, `search.openfoodfacts.org`; ~10 búsquedas/min, por eso solo al pulsar el botón). Las fotos (`item.img`) solo se pintan si vienen de `images.openfoodfacts.org`.
- `extra.js`: fotos reales (`pic()`: foto propia de Open Food Facts → ingrediente de TheMealDB por el nombre inglés `p.en` del mapa `EN` de catalog.js, solo si está en la lista `list.php?i=list`, cacheada 14 días en `cesta.mdb`; URL `…/images/ingredients/<nombre_en_minúsculas_con_guiones_bajos>.png/medium` → emoji si no hay o falla), fotos de platos (`dishPhotos`: Wikipedia en español, `recipe.img`, solo `upload.` o `thumb.wikimedia.org`), escáner (`scanOpen`: `BarcodeDetector` si existe y, si no, Quagga2 de `src/vendor/`, que `build.py` mete en su propio `<script>`; producto por código en Open Food Facts, se recuerda en `S.catalog[].ean`; precios de otros compradores en Open Prices, si responde), precios a mano (`S.px` → `px/<id>` en `precios.json.gz`; `hist()` los junta con los de los tickets), ofertas (`aiOffers`: herramienta de servidor `web_search_20250305` + herramienta `ofertas`; reenvía el turno si `stop_reason` es `pause_turn`; último resultado en `cesta.ofertas`) y menús de Pulso (`set.pulso = [{p: persona, r: repositorio}]`; lee `datos/AAAA-MM.json.gz` de cada repo con la misma clave de GitHub y junta los registros `shop/<lunes>` que publica Pulso; caché de 10 min en `cesta.v1.pulso`).
- Pruebas: `tests/mocks.py` simula los servicios externos (ninguna prueba sale a internet).
- Textos de la app en español con «ustedes» (nunca «vosotros»). En escritorio (≥ 1000 px) la barra inferior pasa a ser lateral.
- `build.py` → `dist/Cesta.html` (funciona con doble clic). `make_web.py` → versión instalable en la raíz (necesita Playwright para los iconos).
- `tests/`: `test_smoke.py` (recorrido completo), `test_sync.py` (dos móviles contra un GitHub simulado), `test_ai.py` (API de Anthropic simulada), `test_offline.py`.

## Compilar, probar y publicar
```
python3 build.py && python3 make_web.py
for t in smoke sync ai offline; do python3 tests/test_$t.py; done
git add -A && git commit -m "…" && git push
```

## Datos (no romper la compatibilidad)
- Estado en localStorage `cesta.v1` (`blank()`/`migrate()` en core.js). Campos nuevos: valor por defecto en `blank()` y relleno en `migrate()`.
- Sincronización con un repo privado, carpeta `cesta/`: `lista.json.gz` (rutas `it/`, `pres/`, `lst/`: cambia mucho), `base.json.gz` (`set`, `meta`, `per/`, `sto/`, `pan/`, `cat/`, `rec/`), `menu.json.gz` (`menu/<lunes>`), `compras-AAAA.json.gz` (`trip/AAAA/<id>`) = gzip de `{v:1, app:'cesta', p:{ruta: valor}, mt:{ruta: ms}}`. Gana la marca de tiempo más reciente; los borrados viajan como `mt` sin valor. `set.theme|me|list|guide|hintLong|lastBackup` son de cada móvil.
- Con la app delante sondea cada 8 s (lista y súper) o 32 s (resto) con `If-None-Match` (los 304 no gastan cuota). Entre subidas deja ≥ 4 s.
- Invitación: `#unir=<base64url de {o, r, t, h, k?, m?}>` (usuario, repo, clave de GitHub, nombre de la casa y, si se elige, clave de la IA). Se borra de la barra al abrirla.
- La clave de la IA (`cesta.ai`) es de cada móvil y nunca viaja a GitHub. Modelos 5.5: sin `tool_choice` forzado; el esfuerzo va en `output_config.effort`. Apuntar y clasificar usan Haiku; el resto, el modelo elegido.
