# Cómo se arma el reel

1. `guion.json`: las líneas. `crudo.py` las dice con Kokoro (licencia Apache 2.0, voz mezclada de `em_alex` y `em_santa`).
2. `rec.js`: graba la página real en un celular simulado (sitio en el puerto 8123), cuadro por cuadro y con toques de verdad. Tomas: `barra catalogo guias idea picks prende lampara`. La lámpara del reel sale con `NOM=lampara2 FORMAS='Reloj de arena,Cilindro,Gota'`. Siempre con `DSF=2.77`.
3. `plan.py v2`: acomoda los tiempos a la voz.
4. `hacer.sh v2 PYTHON`: arma la imagen (`compose.html` y `v2.js`, puerto 8126), la música y los efectos (`audio.py`), y nivela a -14 LUFS.
5. `audit.py v2`: mide movimiento, tramos quietos, empalme y transcribe la voz.

`k.py` y `med.py` apuntan a los modelos descargados en una carpeta temporal: hay que cambiar esas rutas. Las fuentes, `garabatos.webp` y las imágenes de `idea/` se copian de `fonts/` y `assets/idea/`.

Para usar la voz de marca (Gemini, ver `VOZ.md` en la rama `claude/reel-huevito-edicion`) alcanza con reemplazar los `.wav` de `voz/` y repetir los pasos 3 y 4.
