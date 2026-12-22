"use strict";
/* Las tarjetas de las guías son teatritos de papel calado: la ilustración se separa en
   capas que se levantan una por una, con sombra entre ellas y luces que titilan.
   Un solo WebGL dibuja todas; cada tarjeta tiene su lienzo común. Sin WebGL, sin las capas
   o con «reducir movimiento» queda la ilustración de siempre.
   También mueve el mazo: la tarjeta que queda abajo se achica y se corre. */
(() => {
  const root = document.documentElement, reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const quiet = () => reduced.matches || root.classList.contains("quiet");
  try { root.classList.toggle("quiet", sessionStorage.getItem("quiet") === "1"); } catch {}
  const boxes = [...document.querySelectorAll("[data-teatro]")];
  if (!boxes.length) return;

  /* ---------- mazo ---------- */
  const decks = [...document.querySelectorAll(".mazo")].map(el => ({el, cards: [...el.children]}));
  const covered = new Map();
  function shuffle() {
    for (const {el, cards} of decks) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const on = cards.filter(c => !c.hidden), at = on.map(c => c.getBoundingClientRect());
      on.forEach((c, i) => {
        const next = at[i + 1];
        const k = next ? Math.min(1, Math.max(0, (at[i].bottom - next.top) / at[i].height)) : 0;
        if (covered.get(c) === k) return;
        covered.set(c, k);
        c.style.setProperty("--k", quiet() ? 0 : k.toFixed(3));
      });
    }
  }
  function order() {
    for (const {cards} of decks) cards.filter(c => !c.hidden).forEach((c, i) => c.style.setProperty("--i", i));
    covered.clear(); shuffle(); wake();
  }
  // Con el teclado, la tarjeta enfocada puede estar tapada: se vuelve a su lugar en la página.
  document.addEventListener("focusin", e => {
    const card = e.target.closest?.(".mazo > li");
    if (!card || !e.target.matches(":focus-visible")) return;
    let y = card.parentElement.getBoundingClientRect().top + scrollY;
    for (let c = card.previousElementSibling; c; c = c.previousElementSibling)
      if (!c.hidden) y += c.offsetHeight + parseFloat(getComputedStyle(c).marginBottom);
    scrollTo({top: y - (parseFloat(getComputedStyle(card).top) || 100), behavior: "instant"});
  });

  /* ---------- dibujo ---------- */
  const gl = document.createElement("canvas").getContext("webgl", {alpha: false, antialias: false, preserveDrawingBuffer: true});
  const FRAG = `precision highp float;
  uniform sampler2D art, back, data; uniform vec2 size, tilt; uniform vec2 grid; uniform float ratio, open, time, live, unit;
  const float N = 6.;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float deep(vec2 u) { return texture2D(data, (floor(u * grid) + .5) / grid).r; }
  float inside(vec2 u) { return step(0., u.x) * step(u.x, 1.) * step(0., u.y); }
  float spring(float t) { return t <= 0. ? 0. : 1. - exp(-5.2 * t) * cos(7.5 * t); }
  void main() {
    vec2 s = gl_FragCoord.xy / size;
    float card = size.x / size.y;
    vec2 p = vec2((s.x - .5) * card, s.y);
    float fit = max(1., card / ratio) * 1.07;
    vec3 col = mix(vec3(.10, .065, .20), vec3(.17, .115, .30), s.y);
    vec2 cell = floor(gl_FragCoord.xy / unit);
    for (float j = 0.; j < N; j++) {
      float i = N - 1. - j, z = i / (N - 1.);
      float up = spring((open - i * .11) * 1.35);
      float a = (1. - up) * 1.52, c = cos(a), n = sin(a);
      float w = c + .55 * p.y * n;
      if (w < .02) continue;
      float v = p.y / w;
      float x = p.x * (1. - .55 * v * n);
      vec2 q = vec2(x, v - .5) - tilt * (z - .35) * vec2(1., .7);
      q /= 1. + z * .035;
      vec2 u = vec2(.5 + q.x / ratio / fit, .5 + q.y / fit);
      if (i == 0. && up > .9) u = clamp(u, .001, .999);
      if (u.y < 0.) u.y = .002;
      if (u.y > 1. || inside(u) < .5) continue;
      float d = deep(u), cut = i / N;
      if (i > 0. && d < cut) continue;
      float over = step(cut + 1. / N, d) * step(i, N - 1.5);
      vec3 k = mix(texture2D(art, u).rgb, texture2D(back, u).rgb, over);
      vec3 extra = texture2D(data, u).rgb;
      // sombra que tira la capa de adelante
      if (i < N - 1.5) {
        float up2 = clamp(open * 1.2 - .5, 0., 1.), sh = 0.;
        for (float m = 1.; m < 4.; m++) { float o = deep(u + vec2(-.0035, .009) * m); sh += step(cut + 1. / N, o) * smoothstep(.07, .2, o - d); }
        k *= 1. - .17 * sh * up2 * (1. - over);
      }
      // canto del papel: un filo claro donde se cortó
      if (i > 0.) {
        float o = deep(u + vec2(.0018, .005)), rim = step(o, cut) * smoothstep(.12, .2, d - o);
        k = mix(k, vec3(1., .93, .78), rim * .42 * (1. - over));
      }
      // mientras la capa de adelante no se levantó, queda el hueco del recorte
      k = mix(k, vec3(.09, .055, .18), over * .8 * (1. - clamp(spring((open - (i + 1.) * .11) * 1.35) * 1.1, 0., 1.)));
      // luces: laten apenas y a saltos, como un velador viejo
      float f = floor(time * 7.);
      float beat = .5 + .5 * sin(time * 1.7 + u.x * 5.) + .4 * (hash(vec2(f, 2.)) - .5);
      k *= 1. + extra.g * (.30 * beat - .06) * live;
      k += vec3(1., .62, .22) * extra.g * .10 * beat * live;
      vec2 star = floor(u * vec2(90., 90. / ratio));
      float tw = sin(time * (1.5 + 3. * hash(star)) + 40. * hash(star.yx));
      k *= 1. + extra.b * (.9 * step(.2, tw) - .55 * step(tw, -.3)) * live;
      k *= .55 + .45 * clamp(up, 0., 1.) + .10 * n;
      col = k;
      break;
    }
    // polvo en la luz
    for (float m = 0.; m < 2.; m++) {
      vec2 g = vec2(cell.x / 17., cell.y / 17. - time * (.10 + .07 * m) + m * 7.3);
      vec2 id = floor(g), r = vec2(hash(id + m), hash(id.yx + 3. + m));
      vec2 spot = floor((.15 + .7 * vec2(r.x + .12 * sin(time * .8 + r.y * 6.), r.y)) * 17.);
      vec2 here = floor(fract(g) * 17.);
      vec2 u = vec2(.5 + p.x / ratio / fit, .5 + (p.y - .5) / fit);
      float lit = texture2D(data, u).g;
      col += vec3(1., .85, .5) * step(distance(here, spot), .5) * step(.45, r.x) * (.12 + .75 * lit) * smoothstep(1., 1.8, open) * live * (.5 + .5 * sin(time * 2. + r.y * 9.));
    }
    gl_FragColor = vec4(col, 1.);
  }`;
  let U = null;
  if (gl) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }"], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, code); gl.compileShader(sh); gl.attachShader(program, sh);
    }
    gl.linkProgram(program);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.bindAttribLocation(program, 0, "p"); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
      U = Object.fromEntries(["art", "back", "data", "size", "tilt", "ratio", "open", "time", "live", "unit", "grid"].map(n => [n, gl.getUniformLocation(program, n)]));
      gl.uniform1i(U.art, 0); gl.uniform1i(U.back, 1); gl.uniform1i(U.data, 2);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    }
    gl.canvas.addEventListener("webglcontextlost", () => { U = null; for (const s of scenes) s.box.classList.remove("vivo"); });
  }

  const scenes = boxes.map((box, n) => ({box, n, img: box.querySelector("img"), card: box.closest("li") || box, near: false, seen: 0, state: "", sets: null, open: 0, x: 0, y: 0, tx: 0, ty: 0, over: false}));
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), no); i.onerror = no; i.src = src; });
  async function prepare(s) {
    if (s.state || !U) return;
    s.state = "carga";
    try {
      const src = s.img.getAttribute("src");
      const all = await Promise.all([src, src.replace(".webp", "-fondo.webp"), src.replace(".webp", "-capas.webp")].map(load));
      if (!U) return;
      s.ratio = all[0].naturalWidth / all[0].naturalHeight;
      s.grid = [all[2].naturalWidth, all[2].naturalHeight];
      s.sets = all.map(image => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
        return t;
      });
      if (!s.canvas) {
        s.canvas = document.createElement("canvas"); s.canvas.setAttribute("aria-hidden", "true");
        s.box.append(s.canvas); s.ctx = s.canvas.getContext("2d", {alpha: false});
      }
      s.state = "lista"; wake();
    } catch { s.state = "falla"; }
  }
  // Las que quedaron lejos sueltan la memoria de video.
  function drop(s) {
    if (s.state !== "lista") return;
    s.sets.forEach(t => gl.deleteTexture(t)); s.sets = null; s.state = "";
  }

  function paint(s, now) {
    const w = s.box.clientWidth, h = s.box.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2, 1200 / w);
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (!W || !H) return;
    if (s.canvas.width !== W || s.canvas.height !== H) { s.canvas.width = W; s.canvas.height = H; }
    if (gl.canvas.width < W) gl.canvas.width = W;
    if (gl.canvas.height < H) gl.canvas.height = H;
    gl.viewport(0, 0, W, H);
    s.sets.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    gl.uniform2f(U.size, W, H); gl.uniform2f(U.tilt, s.x, s.y); gl.uniform1f(U.ratio, s.ratio);
    gl.uniform1f(U.open, s.open); gl.uniform1f(U.time, now / 1000 % 600 + s.n * 3.1); gl.uniform1f(U.live, 1); gl.uniform2f(U.grid, s.grid[0], s.grid[1]); gl.uniform1f(U.unit, Math.max(1, Math.round(2.4 * dpr)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    s.ctx.drawImage(gl.canvas, 0, gl.canvas.height - H, W, H, 0, 0, W, H);
    s.box.classList.add("vivo");
  }

  let frame = 0, last = 0, drawn = 0, moved = 0;
  function wake() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function tick(now) {
    frame = 0;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (document.hidden) return;
    if (moved) { shuffle(); moved = 0; }
    if (!U || quiet()) return;
    const live = scenes.filter(s => s.near && s.state === "lista" && !s.card.hidden && (covered.get(s.card) || 0) < .97);
    if (!live.length) return;
    let busy = false;
    for (const s of live) {
      const r = s.box.getBoundingClientRect();
      s.view = r.bottom > 0 && r.top < innerHeight;
      if (!s.view) continue;
      if (!s.seen && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height * .45) s.seen = now;
      if (s.seen && s.open < 4) { s.open += dt * 1.15; if (s.open < 2.4) busy = true; }
      // El mouse inclina; si no hay, la inclina el recorrido de la página y un vaivén lento.
      const drift = Math.sin(now / 2100 + s.n), pass = (r.top + r.height / 2) / innerHeight - .5;
      const gx = s.over ? s.tx : drift * .028, gy = s.over ? s.ty : Math.max(-.05, Math.min(.05, pass * -.09));
      const e = 1 - Math.exp(-dt * 7);
      s.x += (gx - s.x) * e; s.y += (gy - s.y) * e;
      if (s.over || Math.abs(gy - s.y) > .002) busy = true;
    }
    // En calma alcanza con 24 cuadros por segundo; al abrirse o moverse, todos.
    if (busy || now - drawn > 40) { drawn = now; for (const s of live) if (s.view) paint(s, now); }
    frame = requestAnimationFrame(tick);
  }

  const watch = new IntersectionObserver(list => {
    for (const e of list) {
      const s = scenes.find(s => s.box === e.target);
      s.near = e.isIntersecting;
      if (s.near) { if (!quiet()) prepare(s); } else drop(s);
    }
    wake();
  }, {rootMargin: "60% 0px"});
  for (const s of scenes) {
    watch.observe(s.box);
    s.card.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = s.box.getBoundingClientRect(); s.over = true;
      s.tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1)) * -.075;
      s.ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1)) * .06;
      wake();
    });
    s.card.addEventListener("pointerleave", () => { s.over = false; });
    // La ilustración viaja y se vuelve la portada de la guía.
    s.card.addEventListener("click", e => { if (!quiet() && e.target.closest("a")) s.box.style.viewTransitionName = "portada"; });
  }
  addEventListener("pageshow", () => { for (const s of scenes) s.box.style.viewTransitionName = ""; order(); });
  addEventListener("scroll", () => { moved = 1; wake(); }, {passive: true});
  addEventListener("resize", () => { covered.clear(); moved = 1; wake(); });
  document.addEventListener("visibilitychange", wake);
  document.addEventListener("mazo", order);

  const still = () => {
    const q = quiet();
    for (const s of scenes) { if (q) s.box.classList.remove("vivo"); else if (s.near) prepare(s); }
    order();
  };
  reduced.addEventListener("change", still);
  new MutationObserver(still).observe(root, {attributeFilter: ["class"]});
  const pause = document.querySelector(".pausa");
  if (pause) {
    const name = () => { pause.textContent = root.classList.contains("quiet") ? "Activar animaciones" : "Pausar animaciones"; };
    pause.hidden = reduced.matches || !U; name();
    pause.onclick = () => {
      const q = root.classList.toggle("quiet"); name();
      try { sessionStorage.setItem("quiet", q ? "1" : "0"); } catch {}
    };
  }
  order();
})();
