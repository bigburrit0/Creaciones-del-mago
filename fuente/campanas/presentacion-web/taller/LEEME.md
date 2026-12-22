# Cómo se arma el reel

1. `guion.json`: las líneas en pantalla. La voz es la de la marca (Gemini, `es-419-techagent-10`): `generar_voz.py --archivo guion-voz.txt` pide una toma con todo el texto y `cortar.py` la separa por frases. La clave va en la variable `GEMINI_API_KEY`, nunca en un archivo.
2. `rec.js`: graba la página real en un celular simulado (sitio en el puerto 8123), cuadro por cuadro y con toques de verdad. Tomas: `barra catalogo guias idea picks prende lampara`. La lámpara del reel sale con `NOM=lampara2 FORMAS='Reloj de arena,Cilindro,Gota'`. Siempre con `DSF=2.77`.
3. `plan.py v2`: acomoda los tiempos a la voz.
4. `hacer.sh v2 PYTHON`: arma la imagen (`compose.html` y `v2.js`, puerto 8126), la música y los efectos (`audio.py`), y nivela a -14 LUFS.
5. `audit.py v2`: mide movimiento, tramos quietos, empalme y transcribe la voz.

`med.py` apunta a los modelos descargados en una carpeta temporal: hay que cambiar esas rutas. Las fuentes, `garabatos.webp` y las imágenes de `idea/` se copian de `fonts/` y `assets/idea/`.

Los cortes de `cortar.py` son de `voz/toma-elegida.wav`: con otra toma hay que volver a marcarlos.
