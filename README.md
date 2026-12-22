# Creaciones del Mago

Landing de impresión y diseño 3D en Montevideo. Sitio estático en pixel art: catálogo por categorías y pedido que se arma solo para mandar por WhatsApp. Publicado con GitHub Pages en creacionesdelmago.com.

La fuente (plantilla, textos de los productos y script de armado) está en `fuente/`.

## Generar el sitio

Con Python 3.12 y la base horaria de Montevideo, desde la raíz del repositorio, ejecutá `python3 -I fuente/tools/guias.py`. El flujo diario usa el mismo comando. Actualiza las guías disponibles, el índice, el mapa, la portada, las categorías, los servicios y los diez talleres. Para regenerar solo la tienda después de editarla podés usar `python3 -I fuente/tools/build.py`.

Las plantillas y los visores se mantienen en `fuente/tienda/src/`, las fichas en `fuente/tienda/datos/productos.json` y la configuración de cada taller en `fuente/tienda/scripts/talleres.py`. Las medidas y las vistas de los diez talleres son para diseñar y consultar. Las imágenes de las guías son ejemplos de la vista previa. El generador de lámparas conserva su propia implementación.

Las animaciones de la tienda están en `fuente/tienda/src/movimiento.js` y `movimiento.css`. Usan las fotos de 32 × 32 (`assets/p/*-px.png`), así que cada producto nuevo necesita la suya. Se apagan con «reducir movimiento», con el botón de pausa y al navegar con teclado. Las fotos del catálogo no se animan al hacer scroll.

La plantilla histórica en `fuente/src/` sigue aportando el arte del taller, las preguntas, los pasos y las escenas. Los artículos se editan en `fuente/guias/`. Si una guía ya publicada desaparece de las fuentes, el generador avisa para poder revisar la ruta antes de reemplazarla.
