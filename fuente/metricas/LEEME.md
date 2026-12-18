# Métricas propias

Cuenta las visitas de creacionesdelmago.com sin Google Analytics, sin cookies y sin contraseñas nuevas.

```
la web (assets/m.js)  ──solo agrega filas──▶  Apps Script (Codigo.gs)  ──▶  planilla privada en tu Google Drive
                                                                                │
                                                     Claude la lee con el conector de Google Drive ──▶ reporte
```

- **`/assets/m.js`** (en la raíz del sitio): el contador. Lo cargan la home, las guías y el taller de lámparas. Si `ENDPOINT` está vacío no manda nada.
- **`Codigo.gs` y `appsscript.json`**: el receptor, pegado en la planilla. Guarda cada visita en la hoja `eventos` y cada 20 minutos rehace la hoja `resumen` (la primera), que es una tabla chica con todo lo que importa por día y por mes.
- **`reporte.py`**: convierte la hoja `resumen` (exportada como CSV) en el reporte. `python3 -I fuente/metricas/reporte.py resumen.csv [AAAA-MM]`.

## Qué cuenta

- Visitas, visitantes nuevos y recurrentes, páginas vistas, página de entrada.
- De dónde llegan: el sitio que mandó a la persona (instagram.com, google.com…), o `utm_source` / `utm_campaign` si el link los tiene, `fbclid` (Facebook) y `gclid` (Google Ads).
- Celular, tablet o computadora (por el tamaño de la pantalla), idioma, hora y día de la semana.
- Clics: «Lo quiero» y qué producto, sacar del pedido, abrir una foto, elegir categoría, «Ver todos», ver cada categoría al pasar, WhatsApp (desde dónde y con cuántas cosas en el pedido), Instagram, links a otros sitios, descargas y botones del taller de lámparas.
- Cuánto se lee cada página (hasta dónde bajó y cuánto tiempo).
- El embudo: visitas → miran un producto → «Lo quiero» → abren WhatsApp.

No guarda IP, nombre, teléfono, el navegador completo ni nada que identifique a la persona. Solo un número al azar que dura lo que dura la visita (30 minutos sin actividad) y un «ya vino antes» en el navegador. Los robots y buscadores no se cuentan.

**Para no contar tus propias visitas**, abrí una vez `https://creacionesdelmago.com/?nocontar` en cada celular y computadora que uses. Para volver a contar: `?contar`.

**Para medir una publicación o campaña**, agregale al link `?utm_source=instagram&utm_campaign=navidad` (o el nombre que quieras). Aparece separada en el reporte.

## Por qué no la pueden tomar ni hackear

- **No hay contraseña ni llave en la web.** La dirección del receptor es pública a propósito, pero lo único que hace es *agregar* una fila. No hay forma de leer, borrar ni cambiar nada desde afuera (`doGet` contesta «ok» y nada más).
- **El script solo puede tocar esa planilla.** `appsscript.json` le da un único permiso, `spreadsheets.currentonly`: aunque alguien abuse de la dirección, el código no puede ver tu Drive, tu Gmail ni otras planillas. Google lo muestra cuando lo autorizás: tiene que decir *solo «Ver y administrar las hojas de cálculo a las que se aplica esta aplicación»*.
- **Lo que llega se revisa.** Solo entran los tipos de evento conocidos y valores con forma válida. El texto se recorta, se guarda como texto (nunca como fórmula: así nadie puede meter `=IMPORTXML(...)` ni links trampa) y hay topes de 150 filas por minuto, 25.000 por día y 300 por visita.
- **Lo peor que puede pasar** es que alguien mande visitas falsas para inflar los números. Los topes lo limitan y los números raros se ven en el reporte. No puede tocar el sitio, tu cuenta ni los datos guardados.
- **La planilla es privada.** No la compartas con nadie ni pongas «cualquier persona con el link». Claude la lee con tu permiso desde el conector de Google Drive, con tu cuenta. Si querés cortarle el acceso, desconectás el conector.
- **Tu cuenta de Google es la llave de todo:** tené activada la verificación en dos pasos.
- **Si alguna vez querés apagarlo:** en Apps Script, *Implementar → Administrar implementaciones → Archivar*. La web sigue funcionando igual (el contador manda y nadie recibe).

## Instalación (una sola vez, unos 10 minutos)

1. Abrí la planilla **«Métricas · Creaciones del Mago»** en tu Google Drive (o creá una planilla nueva con ese nombre).
2. Menú **Extensiones → Apps Script**.
3. Borrá lo que haya en `Código.gs` y pegá todo `fuente/metricas/Codigo.gs`.
4. **Configuración del proyecto** (la ruedita, a la izquierda) → tildá **«Mostrar el archivo de manifiesto "appsscript.json" en el editor»**. Volvé al editor, abrí `appsscript.json` y reemplazalo por `fuente/metricas/appsscript.json`. Guardá (ícono del disquete).
5. Arriba elegí la función **`preparar`** y tocá **Ejecutar**. Google pide permiso: *Revisar permisos* → tu cuenta → si dice «Google no verificó esta app», *Configuración avanzada → Ir a (nombre del proyecto)*. Es tu propio script. **Revisá que el único permiso sea el de las hojas de cálculo de esta aplicación** y aceptá.
6. **Implementar → Nueva implementación** → tipo **Aplicación web**. *Ejecutar como:* **Yo**. *Quién tiene acceso:* **Cualquier persona**. **Implementar**.
7. Copiá la **URL de la aplicación web** (termina en `/exec`) y pasásela a Claude, que la pone en `ENDPOINT` de `assets/m.js` y la publica.

Si después cambiás `Codigo.gs`: *Implementar → Administrar implementaciones → editar (lápiz) → Versión: Nueva versión*. Así la URL sigue siendo la misma.

## Pedir un reporte

Pedile a Claude «haceme el reporte de métricas» (o «de noviembre», «comparalo con el mes pasado»…). Claude busca la planilla en tu Drive, baja la hoja `resumen` como CSV, corre `reporte.py` y te explica qué pasó y qué conviene probar.
