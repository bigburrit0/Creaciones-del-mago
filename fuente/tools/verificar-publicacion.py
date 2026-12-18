"""Compara el sitio de Pages con la salida local, incluso tras un push sin despliegue."""
import argparse
import os
import re
import time
from http.client import HTTPException
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[2]
SITE = "https://creacionesdelmago.com"


def esperados():
    archivos = {
        "/guias/": ROOT / "guias/index.html",
        "/guias/guia.css": ROOT / "guias/guia.css",
        "/sitemap.xml": ROOT / "sitemap.xml",
        "/llms.txt": ROOT / "llms.txt",
    }
    indice = archivos["/guias/"].read_text(encoding="utf-8")
    urls = {n.text for n in ElementTree.parse(archivos["/sitemap.xml"]).iterfind(".//{*}loc")}
    guias = {}
    for pagina in (ROOT / "guias").glob("*/index.html"):
        ruta = f"/guias/{pagina.parent.name}/"
        if SITE + ruta not in urls or f'href="{ruta}"' not in indice:
            raise ValueError(f"Falta {ruta} en el índice o el sitemap local")
        html = pagina.read_text(encoding="utf-8")
        fecha = re.search(r'"datePublished":\s*"([\d-]+)"', html).group(1)
        banner = re.search(r'<meta property="og:image" content="([^"]+)"', html).group(1)
        if not banner.startswith(SITE + "/assets/"):
            raise ValueError(f"Banner inesperado en {ruta}")
        imagen = banner.removeprefix(SITE)
        guias.setdefault(fecha, {}).update({ruta: pagina, imagen: ROOT / imagen.lstrip("/")})

    # También cubre varios estrenos en la misma fecha, sin descargar todo el archivo histórico.
    if not guias:
        raise ValueError("No hay artículos generados")
    archivos.update(guias[max(guias)])
    return {ruta: archivo.read_bytes() for ruta, archivo in archivos.items()}


def coincide(archivos):
    for ruta, contenido in archivos.items():
        url = f"{SITE}{ruta}?verificar={time.time_ns()}"
        try:
            with urlopen(Request(url, headers={"Cache-Control": "no-cache"}), timeout=12) as r:
                if r.status != 200 or r.read(len(contenido) + 1) != contenido:
                    print(f"Contenido distinto en {ruta}", flush=True)
                    return False
        except (OSError, HTTPException) as error:
            print(f"No se pudo comprobar {ruta} ({error})", flush=True)
            return False
    print("Publicación verificada en", SITE, *archivos)
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sondear", action="store_true", help="Informar a Actions si debe republicar")
    sondeo = parser.parse_args().sondear
    archivos = esperados()
    for intento in range(2 if sondeo else 20):
        if intento:
            time.sleep(10 if sondeo else 20)
        if coincide(archivos):
            return
    if not sondeo:
        raise SystemExit("::error::El dominio sigue sin mostrar la publicación esperada.")
    print("::warning::Se necesita un nuevo despliegue de Pages.")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as salida:
        print("pendiente=si", file=salida)


if __name__ == "__main__":
    main()
