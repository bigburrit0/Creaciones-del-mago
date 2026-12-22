/* Un dibujo se hace solo en la hoja, se infla, se para y se vuelve la pieza real.
   Todo depende de un solo valor, de 0 (hoja en blanco) a 1 (pieza), así se puede ir y volver.
   WebGL2 sin librerías. Las imágenes las arma fuente/tools/dibujo.py. */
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
  let value = 0, ready = false;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const part = (v, a, b) => clamp((v - a) / (b - a));
  const ease = x => x * x * (3 - 2 * x);

  /* El fondo tiembla sólo mientras la tarjeta está a la vista. */
  let boil = 0, onView = false;
  setInterval(() => { if (onView && !document.hidden && !calm()) back.style.setProperty("--boil", `calc(var(--w) * ${boil = (boil + 1) % 3})`); }, 190);
  new IntersectionObserver(e => { onView = e.at(-1).isIntersecting; }).observe(card);
  let side = 0;
  function place() {
    const a = card.getBoundingClientRect(), b = stage.getBoundingClientRect(); side = b.width;
    back.style.setProperty("--cx", b.left - a.left + b.width / 2 + "px"); back.style.setProperty("--cy", b.top - a.top + b.height * .44 + "px");
  }
  const burst = k => back.style.setProperty("--burst", k * side * .6 + "px");
  place(); new ResizeObserver(() => { place(); burst(ready ? ease(part(value, .7, .9)) : card.classList.contains("live") ? 0 : 1); }).observe(card);

  const gl = canvas.getContext("webgl2", {alpha: true, antialias: true, premultipliedAlpha: true});
  const plain = () => { card.classList.remove("live"); slide.hidden = pickBox.hidden = true; slide.style.display = pickBox.style.display = "none"; card.classList.remove("wait"); burst(1); };
  if (!gl) return plain();
  card.classList.add("live");
  if (!calm()) card.classList.add("wait");

  const TIME = 6800, GRID = 150, BITS = 54;
  const spring = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-5.2 * x) * Math.cos(9.5 * x) * (1 - x);

  /* matrices 4×4 por columnas */
  const mul = (...all) => all.reduce((a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  });
  const move = (x, y, z) => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1]);
  const size = (x, y, z) => new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]);
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]); };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]); };
  const FAR = 4.4, ZOOM = 1.46 * FAR;                       // 1 unidad ≈ el ancho de la hoja
  const VIEW = mul(new Float32Array([ZOOM,0,0,0, 0,ZOOM,0,0, 0,0,-1.6667,-1, 0,0,-5.3333,0]), move(0, 0, -FAR));

  const HEAD = "#version 300 es\nprecision highp float;\n";
  const SHEET = [HEAD + `in vec2 p; uniform mat4 m; uniform float curl; uniform vec2 shift; out vec2 uv;
    void main(){ uv = vec2(p.x + .5, .5 - p.y); float c = p.x * p.y;
      float z = curl * (.16 * max(c, 0.) * max(c, 0.) * 4. + .05 * p.x * p.x);
      gl_Position = m * vec4(p, z, 1.); gl_Position.xy += shift * gl_Position.w; }`,
    HEAD + `in vec2 uv; out vec4 o; uniform sampler2D paper, art, data; uniform vec2 heart; uniform float down, draw, lift, base, foot, solid;
    void main(){ if (solid > .5) { o = vec4(.129, .082, .208, 1.); return; }
      vec3 c = texture(paper, uv).rgb; vec4 d = texture(data, uv);
      float seen = smoothstep(draw * 1.03 - .004, draw * 1.03 - .03, d.r * 1.02) * step(.001, draw);
      vec3 ink = mix(c, texture(art, uv).rgb, seen);
      c = mix(ink, mix(c, ink, .16), d.b * smoothstep(0., .12, lift));     // queda la marca en la hoja
      vec2 q = vec2(uv.x - (foot - uv.y) * .3 * lift, base - (foot - uv.y) / mix(1., .75, lift));     // la sombra sale del apoyo
      float s = 0.; for (int i = 0; i < 9; i++) s += textureLod(data, q + (vec2(i % 3, i / 3) - 1.) * .022, 3.5).b / 9.;
      c *= 1. - .3 * s * smoothstep(0., .25, lift);
      vec2 k = (uv - vec2(heart.x, foot - .015)) / vec2(.27, .075); c *= 1. - .45 * smoothstep(1., .1, length(k)) * down;
      vec2 e = min(uv, 1. - uv); c = mix(vec3(.129, .082, .208), c, smoothstep(.006, .009, min(e.x, e.y)));
      o = vec4(c, 1.); }`];
  const PIECE = [HEAD + `in vec2 p; uniform mat4 m; uniform sampler2D data; uniform float puff; out vec2 uv; 
    void main(){ uv = vec2(p.x + .5, .5 - p.y); gl_Position = m * vec4(p, textureLod(data, uv, 1.).g * puff, 1.); }`,
    HEAD + `in vec2 uv; out vec4 o; uniform sampler2D art, data, real; uniform float puff, turn, wake; uniform vec2 heart;
    float hash(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
    float noise(vec2 q){ vec2 i = floor(q), f = fract(q); f *= f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main(){ vec4 d = texture(data, uv); const float e = .012;
      vec2 g = vec2(textureLod(data, uv + vec2(e, 0), 2.).g - textureLod(data, uv - vec2(e, 0), 2.).g,
                    textureLod(data, uv - vec2(0, e), 2.).g - textureLod(data, uv + vec2(0, e), 2.).g) * puff / (2. * e);
      vec3 n = normalize(vec3(-g, 1.)); float c = cos(turn), s = sin(turn);
      n = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x);
      vec3 l = normalize(vec3(-.45, .75, .8)); float on = clamp(puff * 6., 0., 1.);
      float shade = mix(1., .62 + .5 * max(dot(n, l), 0.), on), shine = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 42.) * on;
      vec4 wax = vec4(texture(art, uv).rgb * shade + shine * .42, 1.) * smoothstep(.35, .65, d.b);
      vec4 body = texture(real, uv); body.rgb *= 1. + (dot(n, l) - dot(normalize(vec3(-g, 1.)), l)) * .55;
      float edge = wake * 1.25 - distance(uv, heart) * 1.15 - noise(uv * 9.) * .22 - noise(uv * 26.) * .06;
      float k = smoothstep(0., .035, edge); o = mix(wax, body, k);
      o.rgb += vec3(1., .86, .5) * o.a * smoothstep(-.03, .0, edge) * smoothstep(.05, .0, edge) * .8 * step(.001, wake) * step(wake, .999);
      if (o.a < .02) discard; }`];
  const DUST = [HEAD + `in vec2 p; in vec4 seed; uniform mat4 m; uniform float t; out vec3 c;
    void main(){ float a = seed.x * 6.283, v = .45 + seed.y * .75;
      vec3 q = vec3(cos(a) * v * t * .75, (.9 + seed.z * 1.0) * t - 1.55 * t * t, sin(a) * v * t * .55 + .12);
      float w = a * 3. + t * (6. + seed.y * 9.); vec2 k = p * vec2(.032, .017 + .012 * seed.w) * smoothstep(1.25, .85, t) * smoothstep(0., .06, t);
      q += vec3(cos(w) * k.x - sin(w) * k.y, (sin(w) * k.x + cos(w) * k.y) * cos(t * 9. + a), 0.);
      gl_Position = m * vec4(q, 1.); int i = int(seed.w * 4.99);
      c = i == 0 ? vec3(.91,.2,.55) : i == 1 ? vec3(.07,.54,.46) : i == 2 ? vec3(.98,.96,.91) : i == 3 ? vec3(.36,.18,.77) : vec3(.13,.08,.21); }`,
    HEAD + `in vec3 c; out vec4 o; void main(){ o = vec4(c, 1.); }`];

  let programs, meshes, paper, item, turn = 0, speed = 0, frame = 0, started = false, held = null, wanted = 0, slow = 0, sharp = 2;
  const sets = new Map();

  function program([vs, fs]) {
    const pr = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(pr, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(s));
    }
    gl.bindAttribLocation(pr, 0, "p"); gl.bindAttribLocation(pr, 1, "seed"); gl.linkProgram(pr);
    const at = {};
    for (let i = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i--;) { const {name} = gl.getActiveUniform(pr, i); at[name] = gl.getUniformLocation(pr, name); }
    return {pr, at};
  }
  function grid(n) {
    const v = [], f = [];
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) v.push(x / n - .5, y / n - .5);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * (n + 1) + x; f.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(f), gl.STATIC_DRAW);
    return {vao, count: f.length};
  }
  function bits() {
    const m = grid(1), s = []; let a = 7;
    for (let i = 0; i < BITS * 4; i++) { a = a * 16807 % 2147483647; s.push(a / 2147483647); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    return m;
  }
  async function picture(name) {
    const img = new Image(); img.src = "assets/idea/" + name + ".webp"; await img.decode(); return img;
  }
  function texture(img, premultiply) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  /* Por dónde pasa el crayón en cada momento, y dónde apoya la pieza. */
  function route(data, art) {
    const n = 128, c = document.createElement("canvas"); c.width = c.height = n;
    const x = c.getContext("2d", {willReadFrequently: true}); x.imageSmoothingEnabled = false;
    x.drawImage(art, 0, 0, n, n); const color = x.getImageData(0, 0, n, n).data;
    x.drawImage(data, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data;
    const low = [], high = []; let base = 0, sx = 0, sy = 0, all = 0;
    for (let i = 0; i < n * n; i++) {
      const t = d[i * 4], px = i % n, py = i / n | 0, q = [(px + .5) / n, (py + .5) / n, i];
      if (d[i * 4 + 2] > 128) { base = Math.max(base, q[1]); sx += q[0]; sy += q[1]; all++; }
      if (t > 249) continue;
      if (!low[t] || px < low[t][2] % n) low[t] = q;
      if (!high[t] || px > high[t][2] % n) high[t] = q;
    }
    const path = []; let last = [.5, .5, 0];
    for (let t = 0; t < 250; t++) { last = (t & 3) < 2 ? low[t] || last : high[t] || last; path.push([last[0], last[1], t < 113 ? "#4a3d78" : `rgb(${color[last[2] * 4]},${color[last[2] * 4 + 1]},${color[last[2] * 4 + 2]})`]); }
    return {path, base, heart: [sx / all, sy / all]};
  }
  function load(id) {
    if (!sets.has(id)) sets.set(id, Promise.all(["dibujo", "datos", "pieza"].map(k => picture(id + "-" + k))).then(([art, data, real]) =>
      ({...route(data, art), art: texture(art, false), data: texture(data, false), real: texture(real, true)})));
    return sets.get(id);
  }

  function use({pr, at}, set, textures) {
    gl.useProgram(pr);
    Object.entries(textures).forEach(([name, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at[name], i); });
    for (const [name, v] of Object.entries(set)) v.length === 16 ? gl.uniformMatrix4fv(at[name], false, v) : v.length === 2 ? gl.uniform2fv(at[name], v) : gl.uniform1f(at[name], v);
  }
  const fill = mesh => { gl.bindVertexArray(mesh.vao); gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0); };

  function paint() {
    if (!ready || gl.isContextLost()) return;
    const v = value, draw = part(v, .02, .44);
    const tremble = Math.sin(part(v, .45, .54) * Math.PI * 4) * Math.sin(part(v, .45, .54) * Math.PI);
    const down = ease(part(v, .5, .68)), lift = spring(part(v, .54, .8)), puff = spring(part(v, .52, .82));
    const wake = ease(part(v, .68, .86)), jump = Math.sin(part(v, .55, .71) * Math.PI);
    const land = part(v, .7, .8), squash = Math.sin(land * Math.PI * 2) * (1 - land) * .09;
    const sway = Math.sin(part(v, .72, 1) * Math.PI * 2) * -.4 * (1 - part(v, .72, 1) * .35);
    const yaw = sway + turn, tilt = .06 + down * 1.12, base = .5 - item.base;
    const world = mul(VIEW, move(0, .02 - .27 * down, -.42 * down), rotX(.13 * down), rotY(yaw - .05 * (1 - down)), rotX(-tilt));
    const grow = 1 + .06 * down;
    const seat = mul(world, move(0, base + (-.2 - base) * down, 0), rotX(tilt * lift));
    const body = mul(seat, move(0, jump * .2 + .004, 0), size(grow * (1 - squash), grow * (1 + squash), grow), move(0, -base, 0));

    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, sharp));
    if (canvas.width !== w) canvas.width = canvas.height = w;
    gl.viewport(0, 0, w, w); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    const sheet = {m: world, curl: down, draw, lift: clamp(lift), base: item.base, foot: .5 - base - (-.2 - base) * down, heart: item.heart, down: part(v, .66, .72), shift: [0, 0], solid: 0}, pages = {paper, art: item.art, data: item.data};
    use(programs.sheet, {...sheet, solid: 1, shift: [.022, -.026]}, pages); fill(meshes.sheet);
    use(programs.sheet, sheet, pages); fill(meshes.sheet);
    gl.enable(gl.DEPTH_TEST);
    if (v > .45) {
      use(programs.piece, {m: body, puff: Math.max(0, .26 * puff + .07 * Math.abs(tremble)), turn: yaw, wake, heart: item.heart}, {art: item.art, data: item.data, real: item.real});
      fill(meshes.piece);
    }
    const t = part(v, .7, .93) * 1.25;
    if (t > 0 && t < 1.25) {
      use(programs.dust, {m: seat, t}, {}); gl.bindVertexArray(meshes.dust.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, BITS);
    }

    const busy = v > .005 && v < .47;
    crayon.style.visibility = busy ? "visible" : "hidden";
    if (busy) {
      const f = draw * 249, a = item.path[Math.floor(f)], b = item.path[Math.min(249, Math.ceil(f))], k = f % 1, out = ease(part(v, .44, .47));
      const x = a[0] + (b[0] - a[0]) * k - .5, y = .5 - a[1] - (b[1] - a[1]) * k, q = i => world[i] * x + world[4 + i] * y + world[12 + i];
      const X = (.5 + q(0) / q(3) * .59 + out * .5) * side, Y = (.5 - q(1) / q(3) * .59 + out * .4) * side;
      crayon.style.color = a[2];
      crayon.style.transform = `translate(-52%,-3%) translate(${X}px,${Y}px) rotate(${-38 + x * 16}deg)`;
    }
  }

  function show(v) {
    value = clamp(v);
    range.value = Math.round(value * 1000);
    range.style.setProperty("--done", value * 100 + "%");
    burst(ease(part(value, .7, .9)));
    range.setAttribute("aria-valuetext", value < .02 ? "Hoja en blanco" : value < .5 ? "Dibujo" : value < .86 ? "El dibujo sale de la hoja" : "Pieza impresa");
    paint();
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  /* Cuando la pieza aterriza, el botón de WhatsApp acusa el golpe. */
  const nudge = () => send.animate?.([{transform: "none"}, {transform: "scale(1.05,.9)", offset: .18}, {transform: "translateY(-9px) scale(.98,1.05) rotate(-1deg)", offset: .45},
    {transform: "translateY(0) scale(1.02,.96)", offset: .72}, {transform: "none"}], {duration: 620, easing: "ease-out"});
  function play() {
    card.classList.remove("wait");
    stop(); started = true; turn = speed = 0;
    if (quiet()) return show(1);
    let last;
    show(0);
    const step = now => {
      const gap = now - (last ?? now); last = now;
      if (gap > 45 && ++slow === 8) sharp = 1;            // equipo lento: menos resolución, mismo ritmo
      const before = value;
      show(value + Math.min(120, gap) / TIME);
      if (before < .72 && value >= .72) nudge();
               // si la pestaña se frena, no salta
      frame = value < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  }
  /* Al soltarla vuelve al frente con inercia. */
  function settle() {
    stop();
    if (quiet()) { turn = speed = 0; return paint(); }
    let last = performance.now();
    const step = now => {
      const dt = Math.min(.033, Math.max(0, now - last) / 1000); last = now;
      speed += (-34 * turn - 5.5 * speed) * dt; turn = clamp(turn + speed * dt, -.6, .6); paint();
      if (Math.abs(turn) + Math.abs(speed) > .004) frame = requestAnimationFrame(step); else { turn = speed = frame = 0; paint(); }
    };
    frame = requestAnimationFrame(step);
  }

  range.addEventListener("input", () => { stop(); card.classList.remove("wait"); started = true; turn = speed = 0; show(range.value / 1000); });
  canvas.addEventListener("pointerdown", e => {
    if (!ready || e.button) return;
    held = {x: e.clientX, from: turn, at: e.timeStamp, moved: false, last: e.clientX};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!held) return;
    const dx = e.clientX - held.x;
    if (!held.moved && Math.abs(dx) < 6) return;
    if (!held.moved) { held.moved = true; stop(); started = true; held.from = turn; if (value < 1) show(1); }
    const wide = canvas.clientWidth, dt = Math.max(1, e.timeStamp - held.at) / 1000;
    speed = clamp((e.clientX - held.last) / wide * 2.6 / dt, -6, 6); held.last = e.clientX; held.at = e.timeStamp;
    turn = .6 * Math.tanh((held.from + dx / wide * 2.6) / .6); paint();
  });
  canvas.addEventListener("pointerup", () => { const h = held; held = null; if (h) h.moved ? settle() : play(); });
  canvas.addEventListener("pointercancel", () => { const h = held; held = null; if (h?.moved) settle(); });

  async function pick(i, run) {
    const mine = ++wanted;
    picks.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
    const next = await load(picks[i].dataset.id);
    if (mine !== wanted) return;
    stop(); item = next; ready = true; turn = speed = 0;
    if (quiet()) card.classList.remove("wait");
    run ? play() : show(quiet() ? 1 : value);
  }
  picks.forEach((button, i) => button.addEventListener("click", () => { started = true; begin().then(() => pick(i, true)).catch(plain); }));

  /* Nada se descarga hasta que la tarjeta está cerca. */
  let begun;
  const begin = () => begun ??= (async () => {
    programs = {sheet: program(SHEET), piece: program(PIECE), dust: program(DUST)};
    meshes = {sheet: grid(24), piece: grid(GRID), dust: bits()};
    paper = texture(await picture("papel"), false);
  })();
  const near = new IntersectionObserver(e => {
    if (!e.some(x => x.isIntersecting)) return;
    near.disconnect();
    begin().then(() => { if (!wanted) return pick(0, false); }).then(() => {
      const seen = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { seen.disconnect(); if (!started) play(); } }, {threshold: .6});
      seen.observe(stage);
    }).catch(plain);
  }, {rootMargin: "700px"});
  near.observe(stage);
  canvas.addEventListener("webglcontextlost", () => { stop(); crayon.style.visibility = "hidden"; plain(); });
  new ResizeObserver(() => { if (!frame) paint(); }).observe(canvas);
})();
