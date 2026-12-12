# Cesta · la compra de casa, compartida

Lista de la compra para dos (o más), muy visual: cada producto es un mosaico con su emoji y el color de su pasillo. Lo que apunta uno le aparece al otro en su móvil a los pocos segundos.

- **Inicio**: de un vistazo, lo que falta y cuánto costará, qué se come hoy, el presupuesto del mes, avisos de precios («el pollo sube un 10 %», «esta lista sale más barata en…») y lo último que ha hecho cada uno.
- **Lista**: escribe («leche, 2 kg de pollo y pan»), dicta o toca productos del catálogo. Toca para echar al carro; mantén pulsado para cantidad, nota o urgente.
- **Modo súper**: la lista ordenada por pasillos de cada supermercado, la pantalla no se apaga y el otro ve que estás comprando.
- **Despensa**: lo básico de casa con «Hay / Queda poco / Se acabó»; lo que se acaba pasa solo a la lista.
- **Menú**: comidas y cenas de la semana; los ingredientes que faltan pasan a la lista con un toque.
- **Gastos**: historial de compras, gasto por mes, por súper y por persona, precios de cada producto.
- **Resumen del mes**: el mes contado en pantallas, como unas historias. **Reparto en pareja**: la lista dividida por pasillos entre los dos.
- **IA** (opcional, con tu clave de la API de Anthropic): dictar como hablas, fotos de listas, neveras, recetas y tickets, propuesta de menú, «¿qué cocinamos?» y preguntas sobre los gastos.

Funciona sin conexión, se instala en el móvil y sincroniza los datos con un repositorio **privado** aparte.

- La app publicada (GitHub Pages) es lo que hay en la raíz: `index.html`, `sw.js`, `manifest.webmanifest` e `icons/`.
- El código fuente está en `src/`. Ver `CLAUDE.md` para compilar, probar y publicar.
