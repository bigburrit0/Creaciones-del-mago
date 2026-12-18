(function (root) {
  "use strict";

  const stop = new Set("a de del el en la las los o para por un una y".split(" "));
  const aliases = {
    autos: "auto", coches: "auto", coche: "auto", autitos: "autito",
    clickers: "clicker", fidget: "clicker", fidgets: "clicker", llaveros: "llavero",
    exhibidores: "exhibidor", expositor: "exhibidor", expositores: "exhibidor",
    estantes: "estante", estanteria: "estante", comederos: "comedero", pajareras: "pajarera", pajaros: "pajaro",
    llaves: "llave", tableros: "tablero", ajedreces: "ajedrez", piezas: "pieza", repuestos: "repuesto",
    macetas: "maceta", estadios: "estadio", aviones: "avion", figuras: "figura"
  };

  // Los estantes temáticos agrupan franquicias. Cada modelo conserva su propio tema.
  const themes = {
    minecraft: "tnt dragon diorama-mc bonsai torta creeper mc-ajedrez".split(" "),
    "star wars": "r2 tie estrella hoth sw-piezas sw-caja".split(" "),
    pokemon: ["pokebox", "sprigatito"],
    "one piece": ["sunny", "merry", "striker", "tiburon", "fruta"]
  };

  function words(value) {
    const text = String(value ?? "").toLowerCase().normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replace(/\b(\d+)\s*[:/-]\s*(\d+)\b/g, "$1:$2")
      .replace(/\bhotwheels\b/g, "hot wheels")
      .replace(/\bstarwars\b/g, "star wars");
    return (text.match(/[a-z0-9]+(?::\d+)?/g) || []).map(word =>
      Object.hasOwn(aliases, word) ? aliases[word] : word
    );
  }

  function oneEdit(term, word) {
    if (!/^[a-z]+$/.test(word) || Math.abs(term.length - word.length) > 1) return false;
    let first = 0;
    while (first < term.length && term[first] === word[first]) first++;
    const left = term.slice(first);
    const right = word.slice(first);
    if (left.length > right.length) return left.slice(1) === right;
    if (right.length > left.length) return left === right.slice(1);
    return left.slice(1) === right.slice(1) ||
      (left[0] === right[1] && left[1] === right[0] && left.slice(2) === right.slice(2));
  }

  function productWords(product) {
    const title = words(product.name);
    const detail = words(product.desc);
    const originalTags = words(product.tags);
    const tags = originalTags.join(" ")
      .replace(/\bminecraft (?:y )?star wars(?: (?:y )?pokemon)?\b/g, "")
      .replace(/\bone ?piece(?: y figura)?\b/g, "")
      .replace(/\bajedrez y domino\b/g, product.id === "domino" ? "" : "ajedrez")
      .replace(/\bclicker y llavero\b/g, "clicker")
      .replace(/\bpajaro y jardin\b/g, "jardin")
      .replace(/\bfutbol avion rc y fingerboard\b/g, "")
      .split(" ").filter(Boolean);

    for (const [theme, ids] of Object.entries(themes)) {
      if (ids.includes(product.id)) tags.push(...words(theme));
    }
    if (product.id === "tie") tags.push("darth", "vader");
    if (title.includes("estadio")) tags.push("futbol");
    if (title.includes("comedero") || title.includes("pajarera")) tags.push("pajaro");
    if (detail.includes("argolla") && detail.includes("llave")) tags.push("llavero");
    if (product.family === "deportes" && (title.includes("baranda") || title.includes("rampa"))) {
      tags.push("fingerboard");
    }

    const exhibitor = product.family === "autos" && originalTags.includes("exhibidor");
    const ratio = /^\d+:\d+$/;
    const ownScales = [...title, ...detail].filter(word => ratio.test(word));
    const tagScales = tags.filter(word => ratio.test(word));
    if (exhibitor) {
      tags.push("autito");
      const scales = ownScales.length ? ownScales : tagScales;
      // La categoría original confirma 1:64 salvo el modelo marcado como 1:32.
      if (!scales.length && product.id !== "rack-132") tags.push("1:64");
      if ((!scales.length && product.id !== "rack-132") || scales.includes("1:64")) {
        tags.push("hot", "wheels", "matchbox");
      }
    }
    if (ownScales.length) {
      return { title, detail, tags: tags.filter(word => !ratio.test(word) || ownScales.includes(word)) };
    }
    return { title, detail, tags };
  }

  function buscarProductos(productos, consulta = "", familia = "") {
    const query = words(consulta).filter(word => !stop.has(word));
    const terms = [...new Set(query)];
    const pool = !familia || familia === "todos"
      ? productos
      : productos.filter(product => product.family === familia);
    if (!terms.length) return pool.slice();

    const phrase = query.join(" ");
    const ranked = [];
    for (const product of pool) {
      const { title, detail, tags } = productWords(product);
      const id = String(product.id ?? "");
      let score = 0;
      let typos = 0;

      for (const term of terms) {
        if (title.includes(term)) score += 10;
        else if (id === term || tags.includes(term)) score += 6;
        else if (detail.includes(term)) score += 4;
        else if (/^[a-z]{4,}$/.test(term) && title.some(word => word.startsWith(term))) score += 3;
        else if (typos === 0 && /^[a-z]{5,}$/.test(term) && title.some(word => oneEdit(term, word))) {
          score += 1;
          typos++;
        } else {
          score = 0;
          break;
        }
      }
      if (!score) continue;
      const productName = title.filter(word => !stop.has(word)).join(" ");
      if (productName === phrase) score += 20;
      else if ((" " + productName + " ").includes(" " + phrase + " ")) score += 5;
      ranked.push({ product, score });
    }
    return ranked.sort((a, b) => b.score - a.score).map(result => result.product);
  }

  root.buscarProductos = buscarProductos;
  if (typeof module === "object" && module.exports) module.exports = buscarProductos;
})(globalThis);
