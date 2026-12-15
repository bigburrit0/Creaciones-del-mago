# Taller de lámparas

El creador de lámparas de `creacionesdelmago.com/lampara/`. La persona elige la luz de adentro, la silueta, el relieve, las medidas, la base o la corona del colgante, el material y el color. La página revisa que se pueda imprimir en la A1, calcula peso, tiempo y filamento, deja bajar los STL y la receta, y arma el mensaje de WhatsApp con el link del diseño.

GitHub Pages sirve lo armado en `lampara/` de la raíz. Esta carpeta solo hace falta para cambiar algo.

## Comandos

Desde `fuente/lampara/`:

- `npm install`: una sola vez (necesita Node 20 o más nuevo).
- `npm run dev`: servidor de prueba con recarga.
- `npm test`: arma todos los modelos de ejemplo y combinaciones al azar, y revisa que cada pieza sea un sólido cerrado, que entre en la cama, que el encastre exista y no choque con la parte eléctrica. `N=300 npm test` prueba más combinaciones.
- `npm run build`: escribe `lampara/` en la raíz. Después de armar, se suben juntos la fuente y `lampara/`.
- `npm run preview`: sirve la raíz del repo en `localhost:8080` para ver la página como en la web.
- Agregar `?debug` a la URL deja `window.__taller` en la consola.

## Dónde está cada cosa

- `src/config/hardwareSpecs.js`: medidas de la impresora, portalámparas (E27, E14), disco LED USB, vela LED, lámparas, materiales y colores. Las medidas eléctricas son de referencia: conviene medir las piezas que se compran acá antes de imprimir una tanda.
- `src/config/presets.js`: siluetas, secciones, relieves, estilos de base y los modelos de ejemplo.
- `src/core/params.js`: rangos de cada opción, valores por defecto, limpieza de lo que entra y el link para compartir (`#d=`).
- `src/core/constraints.js`: las reglas de impresión que corrigen solas (radio mínimo para el encastre, relieve mínimo de 4 mm, profundidad según la pared, que la base entre en la cama).
- `src/geometry/`: la pantalla (malla propia), la base y la corona (operaciones sólidas con manifold-3d) y las piezas eléctricas que se ven en rayos X.
- `src/analysis/printAnalysis.js`: volumen, peso, tiempo, voladizos, distancia a la luz, estabilidad y cuánta luz pasa.
- `src/scene/studioScene.js`: la escena 3D (luz de adentro que atraviesa la pared, noche, rayos X, voladizos, cama A1, cotas).
- `src/ui/`: el panel y el editor del perfil.
- `src/export/exporters.js`: STL, receta JSON, foto y mensaje de WhatsApp.
