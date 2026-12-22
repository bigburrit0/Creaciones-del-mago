/* Fotos del catálogo que nacen de un dibujo.
   En la ficha: la escena 3D completa (escena.js). En la tarjeta, con mouse: una versión chica, sin 3D.
   Las tarjetas no se animan al hacer scroll: sólo cuando la persona las toca o les pasa por encima. */
window.magoFicha = (() => {
  "use strict";
  const $ = s => document.querySelector(s), root = document.body.dataset.root || "";
  const HAND = new Set(["ovni", "hamster", "calavera", "rana", "osito", "hongo"]);
  const box = $(".nacer"), swap = $("#ver-dibujo");
  const has = id => id !== "infinito" && !id.startsWith("job-");      // sin recorte: quedan como foto
  const seen = new Set();
  let scene, id = "", timer = 0, turnNo = 0;

  const label = () => { const on = box.classList.contains("on"); swap.textContent = on ? "Ver la foto" : "Ver el dibujo"; };
  function close() {
    clearTimeout(timer); turnNo++;
    scene?.cancel(); box.classList.remove("on", "color"); label();
  }
  async function open() {
    clearTimeout(timer);
    const mine = ++turnNo, wanted = id;
    scene ??= window.magoEscena({canvas: box.querySelector("canvas"), crayon: box.querySelector("svg"), root, time: 4600, spread: .5, quiet: () => !mago.can(),
      onframe: v => box.classList.toggle("color", v > .72), onlost: () => { close(); swap.hidden = true; },
      tap: () => scene.busy() ? scene.seek(1) : scene.play()});
    if (!scene) { swap.hidden = true; return; }
    swap.disabled = true;
    try {
      const old = box.classList.contains("on");
      if (!old) { box.classList.add("ready"); }
      if (await scene.pick(wanted, false) && mine === turnNo) { box.classList.add("on"); label(); scene.play(); }
    } catch { if (mine === turnNo) { close(); swap.hidden = true; } }
    finally { swap.disabled = false; }
  }
  /* Cada vez que la ficha muestra una foto. La primera de cada pieza sale sola del dibujo, una vez por visita. */
  function photo(file, first, delay) {
    close();
    id = file.split("/").pop().replace(".webp", "");
    swap.hidden = !has(id);
    if (!first || swap.hidden || seen.has(id) || !mago.can()) return;
    seen.add(id);
    timer = setTimeout(open, delay);
  }
  $("#quick").addEventListener("close", close);
  swap.addEventListener("click", () => box.classList.contains("on") ? close() : open());
  // Dentro de la escena el dedo gira la pieza: no cambia de foto.
  for (const type of ["touchstart", "touchend"]) box.addEventListener(type, e => e.stopPropagation(), {passive: true});

  /* Tarjetas, sólo con mouse. */
  function cards(grid) {
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    let now;
    const leave = () => { now?.classList.remove("nace"); now = null; };
    grid.addEventListener("pointerover", async e => {
      const card = e.target.closest(".photo");
      if (card === now) return;
      leave();
      if (!card || !mago.can()) return;
      now = card;
      const key = card.closest(".item")?.dataset.id;
      if (!key || !has(key)) return;
      let leaf = card.querySelector(".brote");
      if (!leaf || leaf.dataset.id !== key) {
        leaf?.remove();
        leaf = document.createElement("div"); leaf.className = "brote"; leaf.dataset.id = key; leaf.setAttribute("aria-hidden", "true");
        const path = root + "assets/" + (HAND.has(key) ? "idea/" : "crayon/") + key;
        for (const k of ["dibujo", "pieza"]) { const img = new Image(640, 640); img.alt = ""; img.className = k; img.src = path + "-" + k + ".webp"; leaf.append(img); }
        card.querySelector("img").after(leaf);
      }
      try { await Promise.all([...leaf.children].map(i => i.decode())); } catch { leaf.remove(); return; }
      if (now === card) { leaf.getBoundingClientRect(); card.classList.add("nace"); }
    });
    grid.addEventListener("pointerleave", leave);
  }
  return {photo, close, cards};
})();
