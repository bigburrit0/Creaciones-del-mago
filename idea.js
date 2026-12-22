/* Un dibujo se hace solo en la hoja, se infla, se para y se vuelve la pieza real.
   La escena 3D está en escena.js. */
(() => {
  "use strict";
  const card = document.querySelector("#imaginacion");

  /* ---------- Qué tenés: cambia el botón y el mensaje ---------- */
  const TEXT = {
    dibujo: ["Mandame tu dibujo", "Hola, tengo un dibujo y quiero verlo hecho en 3D. Te lo mando por acá."],
    foto: ["Mandame la foto", "Hola, tengo una foto de algo que quiero hacer en 3D. Te la mando por acá."],
    captura: ["Mandame la captura", "Hola, tengo una captura de algo que quiero hacer en 3D. Te la mando por acá."],
    idea: ["Contame tu idea", "Hola, tengo una idea para hacer en 3D. Te cuento:"]
  };
  const send = card.querySelector(".idea-send");
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("quiet");
  /* Las letras giran una por una. El nombre del botón queda entero para el lector de pantalla. */
  function relabel(text) {
    const box = send.querySelector(".idea-label");
    if (box.dataset.text === text) return;
    const first = !box.dataset.text; box.dataset.text = text;
    if (first || calm() || !box.animate) { box.textContent = text; return; }
    send.setAttribute("aria-label", text);
    box.replaceChildren(...[...text].map((letter, i) => {
      const el = document.createElement("i"); el.textContent = letter;
      el.animate([{transform: "rotateX(-95deg) translateY(-6px)", opacity: 0}, {transform: "rotateX(22deg)", opacity: 1, offset: .6}, {transform: "none"}],
        {duration: 420, delay: i * 18, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards"});
      return el;
    }));
  }
  const choose = () => {
    const [label, message] = TEXT[card.querySelector("[name=tengo]:checked").value];
    relabel(label);
    send.href = "https://wa.me/59892104419?text=" + encodeURIComponent(message);
  };
  card.querySelector(".idea-what").addEventListener("change", choose);
  choose();

  /* ---------- Escena ---------- */
  const stage = card.querySelector(".idea-stage"), canvas = stage.querySelector("canvas"), crayon = stage.querySelector(".idea-crayon");
  const range = card.querySelector("input[type=range]"), picks = [...card.querySelectorAll(".idea-picks button")];
  const slide = card.querySelector(".idea-slide"), pickBox = card.querySelector(".idea-picks");
  const quiet = calm, back = card.querySelector(".idea-back");
  let scene, started = false, side = 0, boil = 0, onView = false;

  /* El fondo tiembla sólo mientras la tarjeta está a la vista. */
  setInterval(() => { if (onView && !document.hidden && !calm()) back.style.setProperty("--boil", `calc(var(--w) * ${boil = (boil + 1) % 3})`); }, 190);
  new IntersectionObserver(e => { onView = e.at(-1).isIntersecting; }).observe(card);
  function place() {
    const a = card.getBoundingClientRect(), b = stage.getBoundingClientRect(); side = b.width;
    back.style.setProperty("--cx", b.left - a.left + b.width / 2 + "px"); back.style.setProperty("--cy", b.top - a.top + b.height * .44 + "px");
  }
  const burst = k => back.style.setProperty("--burst", k * side * .6 + "px");
  const heat = v => clamp((v - .7) / .2), clamp = x => Math.min(1, Math.max(0, x)), ease = x => x * x * (3 - 2 * x);
  place(); new ResizeObserver(() => { place(); burst(scene?.ready() ? ease(heat(scene.value())) : card.classList.contains("live") ? 0 : 1); }).observe(card);
  const plain = () => { card.classList.remove("live"); slide.hidden = pickBox.hidden = true; slide.style.display = pickBox.style.display = "none"; card.classList.remove("wait"); burst(1); };

  /* Cuando la pieza aterriza, el botón de WhatsApp acusa el golpe. */
  const nudge = () => send.animate?.([{transform: "none"}, {transform: "scale(1.05,.9)", offset: .18}, {transform: "translateY(-9px) scale(.98,1.05) rotate(-1deg)", offset: .45},
    {transform: "translateY(0) scale(1.02,.96)", offset: .72}, {transform: "none"}], {duration: 620, easing: "ease-out"});
  const use = () => { started = true; card.classList.remove("wait"); };
  scene = window.magoEscena({canvas, crayon, quiet, onland: nudge, onuse: use, onlost: plain, tap: () => { use(); scene.play(); }, onframe(v) {
    range.value = Math.round(v * 1000);
    range.style.setProperty("--done", v * 100 + "%");
    burst(ease(heat(v)));
    range.setAttribute("aria-valuetext", v < .02 ? "Hoja en blanco" : v < .5 ? "Dibujo" : v < .86 ? "El dibujo sale de la hoja" : "Pieza impresa");
  }});
  if (!scene) return plain();
  card.classList.add("live");
  if (!calm()) card.classList.add("wait");
  range.addEventListener("input", () => { use(); scene.seek(range.value / 1000); });
  picks.forEach((button, i) => button.addEventListener("click", () => {
    use(); picks.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    scene.pick(button.dataset.id, true).catch(plain);
  }));

  /* Nada se descarga hasta que la tarjeta está cerca. */
  const near = new IntersectionObserver(e => {
    if (!e.some(x => x.isIntersecting)) return;
    near.disconnect();
    (started ? Promise.resolve() : scene.pick(picks[0].dataset.id, false)).then(() => {
      if (quiet()) card.classList.remove("wait");
      const seen = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { seen.disconnect(); if (!started) tapped(); } }, {threshold: .6});
      seen.observe(stage);
    }).catch(plain);
  }, {rootMargin: "700px"});
  const tapped = () => { use(); scene.play(); };
  near.observe(stage);
})();
