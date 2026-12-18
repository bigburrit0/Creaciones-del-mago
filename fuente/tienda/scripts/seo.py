"""Genera metadatos y el sitemap propuesto para el sitio estático."""

import json
from html import escape
from pathlib import Path
from urllib.parse import quote, urljoin
from xml.etree import ElementTree

BASE = "https://creacionesdelmago.com/"
BRAND = "Creaciones del Mago"
BUSINESS_ID = BASE + "#negocio"
WEBSITE_ID = BASE + "#web"
CATALOG = BASE + "catalogo/"
OG_IMAGE = BASE + "assets/px/og.png"
SITEMAP_NAMESPACE = "http://www.sitemaps.org/schemas/sitemap/0.9"
ORIGINAL_SITEMAP = (
    Path(__file__).resolve().parents[1] / "fuentes" / "web-2026-12-18" / "sitemap.xml"
)

HOME_TITLE = f"Impresión 3D a medida en Montevideo | {BRAND}"
HOME_DESCRIPTION = (
    "Imprimo en 3D en Montevideo a partir de tu archivo, foto o medidas. "
    "Explorá el catálogo o diseñá tu lámpara. Te paso precio y fecha por WhatsApp."
)
CATALOG_DESCRIPTION = (
    "Elegí entre ajedreces, exhibidores para autitos, clickers, figuras y piezas para casa y hobbies. "
    "Imprimo a pedido en Montevideo y envío a Uruguay."
)


def _family_url(family_id):
    return f"{CATALOG}{quote(family_id, safe='')}/"


def _photos(product):
    return [urljoin(BASE, image_path) for image_path, _ in product["gallery"]]


def _featured_photo(products):
    for product in products:
        if product["mine"] and product["gallery"]:
            return _photos(product)[0], product["name"]
    if products and products[0]["gallery"]:
        return _photos(products[0])[0], products[0]["name"]
    return OG_IMAGE, BRAND


def _business(photo):
    return {
        "@type": "LocalBusiness",
        "@id": BUSINESS_ID,
        "name": BRAND,
        "url": BASE,
        "description": HOME_DESCRIPTION,
        "image": photo,
        "logo": BASE + "assets/px/apple-touch-icon.png",
        "telephone": "+598 92 104 419",
        "address": {
            "@type": "PostalAddress",
            "addressLocality": "Montevideo",
            "addressCountry": "UY",
        },
        "areaServed": [
            {"@type": "City", "name": "Montevideo"},
            {"@type": "Country", "name": "Uruguay"},
        ],
        "sameAs": ["https://www.instagram.com/creacionesdelmago/"],
    }


def _breadcrumbs(url, family):
    trail = [("Inicio", BASE), ("Catálogo", CATALOG)]
    if family is not None:
        trail.append((family["title"], url))
    return {
        "@type": "BreadcrumbList",
        "@id": url + "#navegacion",
        "itemListElement": [
            {"@type": "ListItem", "position": position, "name": name, "item": page_url}
            for position, (name, page_url) in enumerate(trail, start=1)
        ],
    }


def _list_entry(position, product):
    product_url = _family_url(product["family"]) + "#pieza-" + quote(product["id"], safe="")
    item = {
        "@type": "Thing",
        "@id": product_url,
        "url": product_url,
        "name": product["name"],
        "description": product["desc"],
    }
    photos = _photos(product)
    if photos:
        item["image"] = photos[0]
    return {"@type": "ListItem", "position": position, "item": item}


def _collection(url, name, description, products):
    return {
        "@type": "CollectionPage",
        "@id": url,
        "url": url,
        "name": name,
        "description": description,
        "inLanguage": "es-UY",
        "isPartOf": {"@id": WEBSITE_ID},
        "breadcrumb": {"@id": url + "#navegacion"},
        "mainEntity": {
            "@type": "ItemList",
            "numberOfItems": len(products),
            "itemListElement": [
                _list_entry(position, product)
                for position, product in enumerate(products, start=1)
            ],
        },
    }


def _json_ld(graph):
    data = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False)
    return data.replace("<", "\\u003c")


def _meta(attribute, key, value):
    return f'<meta {attribute}="{key}" content="{escape(value, quote=True)}">'


def head(family, products, content):
    """Devuelve el título, metadatos sociales, canonical y JSON-LD de la ruta."""
    if family is None:
        url, title, description = BASE, HOME_TITLE, HOME_DESCRIPTION
        image, image_alt = OG_IMAGE, BRAND
        graph = [
            _business(image),
            {
                "@type": "WebSite",
                "@id": WEBSITE_ID,
                "url": BASE,
                "name": BRAND,
                "inLanguage": "es-UY",
                "publisher": {"@id": BUSINESS_ID},
            },
        ]
    else:
        selected_family = None
        if family == "todos":
            url, name, description = CATALOG, "Catálogo de impresión 3D en Montevideo", CATALOG_DESCRIPTION
        else:
            selected_family = {entry["id"]: entry for entry in content["families"]}[family]
            url = _family_url(family)
            name, description = selected_family["heading"], selected_family["intro"]
            products = [product for product in products if product["family"] == family]
        title = f"{name} | {BRAND}"
        image, image_alt = _featured_photo(products)
        graph = [_collection(url, name, description, products), _breadcrumbs(url, selected_family)]

    fields = [
        f"<title>{escape(title)}</title>",
        _meta("name", "description", description),
        f'<link rel="canonical" href="{escape(url, quote=True)}">',
    ]
    open_graph = {
        "type": "website",
        "locale": "es_UY",
        "site_name": BRAND,
        "url": url,
        "title": title,
        "description": description,
        "image": image,
        "image:alt": image_alt,
    }
    twitter = {
        "card": "summary_large_image",
        "title": title,
        "description": description,
        "image": image,
        "image:alt": image_alt,
    }
    fields.extend(_meta("property", f"og:{key}", value) for key, value in open_graph.items())
    fields.extend(_meta("name", f"twitter:{key}", value) for key, value in twitter.items())
    fields.append(f'<script type="application/ld+json">{_json_ld(graph)}</script>')
    return "\n".join(fields)
