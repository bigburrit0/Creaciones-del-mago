# Taller de los reels del Centenario

Tres reels hechos con las seis imágenes 3D que mandó quien diseñó la maqueta. No hay modelo 3D: se midió la cámara de cada
imagen con las líneas de la cancha, se armó un volumen simple con esas medidas y se lo vistió con los píxeles de las imágenes.
Por eso la maqueta puede girar, abrirse y armarse.

## Rehacer un reel

    pip install numpy scipy opencv-python-headless
    python3 -m http.server 8127 &        # en esta carpeta
    bash hacer.sh tribuna                # tribuna, pasos u obreros

`node revisar.js REEL` avisa si un texto se sale, se pisa con otro o dura muy poco.

## Ponerle la voz

    python3 voz.py tribuna               # graba una toma y la corta por frases en voz/tribuna/
    python3 toma1.py tribuna gemini-3.8-flash-lite-tts toma.wav && python3 voz.py tribuna toma.wav   # otra versión del motor, misma voz
    bash hacer.sh tribuna

La clave de Gemini va solo en los ajustes del entorno (Network secrets: `generativelanguage.googleapis.com`, encabezado
`x-goog-api-key`). Nunca en un archivo. Si hay voz, los tiempos de imagen y texto salen de ella; si no, se estiman.

## Archivos

- `guion.json`: lo que dice la voz (`di`) y lo que se lee (`txt`, con `*subrayado*` y `|` para cortar renglón).
- `contenido.py`: el porqué, las fuentes y los textos para publicar. `pagina.py` arma con eso la página y `GUIONES.md`.
- `escenas-*.js`: cámara y movimientos de cada reel. `motor.js` y `estadio.js`: la maqueta. `compose.html`: carteles y fondos.
- `audio.py`, `estilos.py`, `banda.py`: música y efectos, sintetizados acá. `nivel.py`: volumen final.
- `A.jpg` … `D4.jpg`: las imágenes 3D, mejoradas de resolución y sin fondo.

Voces grabadas el 23/12/2026: `pasos` con `gemini-3.8-flash-tts` (el motor aprobado); `tribuna` y `obreros` con
`gemini-3.8-flash-lite-tts`, porque el plan gratis da 10 pedidos por día a cada motor. Misma voz: `es-419-techagent-10`.
