/* El dibujo se imprime capa por capa. Se puede arrastrar, repetir o frenar en cualquier momento. */
(() => {
  "use strict";
  const card = document.querySelector("#imaginacion");
  const stage = card.querySelector(".idea-stage"), range = card.querySelector("input[type=range]");
  const pairs = [...card.querySelectorAll(".idea-pair")], picks = [...card.querySelectorAll(".idea-picks button")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const quiet = () => still.matches || document.documentElement.classList.contains("quiet");
  const LAYERS = 46, SWEEPS = 11, TIME = 4200;
  let frame = 0, started = false;

  function show(value) {
    const p = Math.round(value * LAYERS) / LAYERS;
    const sweep = value * SWEEPS % 2;
    stage.style.setProperty("--p", p);
    stage.style.setProperty("--x", sweep > 1 ? 2 - sweep : sweep);
    stage.dataset.end = value <= 0 ? "drawing" : value >= 1 ? "real" : "";
    range.value = Math.round(value * 100);
    range.setAttribute("aria-valuetext", value <= 0 ? "Dibujo" : value >= 1 ? "Pieza impresa" : range.value + " % impresa");
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function print() {
    stop();
    started = true;
    if (quiet()) return show(.5);
    show(0);
    let start;
    const step = now => {
      start ??= now + 550;              // un momento para mirar el dibujo
      const t = Math.min(1, Math.max(0, (now - start) / TIME));
      show(t);
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }

  range.addEventListener("input", () => { stop(); started = true; show(range.value / 100); });
  stage.addEventListener("click", print);
  picks.forEach((button, i) => button.addEventListener("click", async () => {
    stop();
    started = true;
    picks.forEach(b => b.setAttribute("aria-pressed", b === button));
    pairs.forEach((pair, n) => pair.hidden = n !== i);
    show(0);
    await Promise.all([...pairs[i].querySelectorAll("img")].map(img => { img.loading = "eager"; return img.decode().catch(() => {}); }));
    if (!pairs[i].hidden && !frame && range.value === "0") print();
  }));

  const TEXT = {
    dibujo: ["Mandame tu dibujo", "Hola, tengo un dibujo y quiero verlo hecho en 3D. Te lo mando por acá."],
    foto: ["Mandame la foto", "Hola, tengo una foto de algo que quiero hacer en 3D. Te la mando por acá."],
    captura: ["Mandame la captura", "Hola, tengo una captura de algo que quiero hacer en 3D. Te la mando por acá."],
    idea: ["Contame tu idea", "Hola, tengo una idea para hacer en 3D. Te cuento:"]
  };
  const send = card.querySelector(".idea-send");
  const choose = () => {
    const [label, message] = TEXT[card.querySelector("[name=tengo]:checked").value];
    send.querySelector("span").textContent = label;
    send.href = "https://wa.me/59892104419?text=" + encodeURIComponent(message);
  };
  card.querySelector(".idea-what").addEventListener("change", choose);
  choose();

  show(quiet() ? .5 : 0);
  if (!quiet()) new IntersectionObserver((entries, self) => {
    if (!entries.some(e => e.isIntersecting)) return;
    self.disconnect();
    if (!started) print();
  }, {threshold: .6}).observe(stage);
})();
