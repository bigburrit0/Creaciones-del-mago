# Fuente de la web

Acá está lo que arma `index.html`. No hace falta para que la web funcione: GitHub Pages sirve el `index.html` de la raíz.

- `src/index.tpl.html`, `src/page.css`, `src/page.js`: la plantilla, los estilos y la interacción.
- `tools/catalog.py`: las categorías, los textos de cada producto y las fotos extra de la galería (`FOTOS`). Para cambiar un texto o agregar un producto, se edita acá. (`tools/shelves.py` es una copia vieja que ya no se usa.)
- `tools/build.py`: junta todo en un solo `index.html`. Desde la raíz del repo: `python3 -I fuente/tools/build.py` (escribe el `index.html` de la raíz). Si la carpeta `fuente/` tiene su propio `assets/`, lo escribe ahí.
- `tools/photos.py` e `imgs.py`: recortan las fotos a cuadrado (600 px) y las dejan en `fotos/originales/`. Después va `fondo.py`. Las fotos de celular (marca "m") se retocan solas; si hay una versión editada con IA en `fotos/ia/`, se usa esa. `python3 -I fuente/tools/imgs.py medieval vikingos` rehace solo esas.
- `tools/fondo.py`: pone todas las piezas sobre el mismo fondo claro (`#f0eef3`), con la misma escala y la misma sombra. Lee la foto de `fotos/originales/` y su recorte de `fotos/mascaras/` (blanco = pieza, negro = fondo) y escribe `assets/p/` y `mini/`. No redibuja la pieza. Necesita numpy, scipy, pillow y pymatting. Una foto nueva sin recorte sale con su fondo de siempre hasta que se le haga uno. `infinito` llena todo el cuadro y no tiene fondo para cambiar.
- Tarjeta «De tu imaginación a la vida real» (portada): `tienda/src/idea.html`, `idea.css` e `idea.js`. Los ejemplos se eligen en `EJEMPLOS` (`tienda/scripts/generar.py`) y los dibujos los hace `tools/dibujo.py`, trazados sobre piezas propias. Si un cliente autoriza a mostrar su dibujo y su pieza, conviene reemplazarlos por ese caso real y sacar el aviso «El dibujo es de ejemplo».
- Fotos del catálogo que salen del dibujo: `tienda/src/ficha.js`, `ficha.css` y `escena.js` (la misma escena que usa la portada). Al sumar o cambiar una foto, después de `tools/fondo.py` hay que correr `tools/crayon.py <id>`. Si faltan esos archivos, la ficha muestra la foto y listo.
- Tarjetas de las guías (índice y portada): `tienda/src/teatro.js` y `teatro.css`. La ilustración se abre en capas de papel y las tarjetas se apilan. Las capas están en `assets/teatro/` y las hace `tools/teatro.py` (la primera vez hay que bajar el modelo, el link está adentro). Al sumar una guía con ilustración nueva: `tools/teatro.py MODELO.onnx imagen.webp`. Si faltan las capas, la tarjeta muestra la ilustración quieta.
- `tienda/scripts/cabezal.py`, `tienda/src/cabezal.css` y `cabezal.js`: el encabezado que comparten la tienda, los talleres, las guías y las lámparas. En `lampara/index.html` hay una copia: si cambia el menú, actualizarla ahí.
- Letras: Bitcount Prop Single (títulos) y Rambla (texto), las dos con licencia OFL (`fonts/OFL-*.txt`). Los archivos de Rambla están recortados y su nombre interno es «Costanera Mago», porque la licencia reserva el nombre original para la versión sin modificar.
- `fotos/vendidos/`: los originales de las fotos propias de vendidos. `fotos/IMAGENES-ANTIGRAVITY.md`: qué le toca a la IA y con qué reglas.
- `INVESTIGACION-CATALOGO-LITE.md`: la investigación del catálogo lite (v10) y qué se hizo.
- `COPY-RULES.md`: las reglas de texto. `BRIEF.md`: las decisiones de diseño.

Guías (blog): `guias/` en la raíz se genera con `python3 -I fuente/tools/guias.py` desde los textos de `fuente/guias/`. Ver `fuente/guias/LEEME.md`. Ese script también regenera `sitemap.xml` y la sección «Guías» de `llms.txt`.

Extras en la raíz del sitio (`robots.txt` se edita a mano; `sitemap.xml` y la sección «Guías» de `llms.txt` los regenera `guias.py`): `robots.txt`, `sitemap.xml`, `llms.txt`. Si cambian los datos (tamaño, materiales, zona, teléfono), actualizarlos junto con `FAQ` en `tools/build.py`. El usuario de Instagram está en `IG_URL` e `IG_HANDLE` (arriba de `tools/build.py`).

Taller de lámparas (`/lampara/`): el creador de lámparas en 3D. La fuente está en `fuente/lampara/` (Vite + Three.js + manifold-3d) y lo armado se escribe en `lampara/` de la raíz, que es lo que sirve GitHub Pages. Ver `fuente/lampara/LEEME.md`. La URL ya está en `sitemap.xml` (la agrega `guias.py`) y en la sección «Páginas» de `llms.txt`.

Sala del taller de lámparas en la home (`#lamparas`, entre el catálogo y «A medida»): el texto está en `src/index.tpl.html`, los estilos en `src/page.css` («el taller de lámparas») y el dibujo en pixel art sale de `tools/lampscene.py` (cuatro pantallas que se prenden de a una; se cambian ahí). La pestaña «Lámparas» del encabezado está en la home y en `tools/guias.py`.
