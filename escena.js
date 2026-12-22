/* Escena 3D: un dibujo se hace solo en la hoja, se infla, se para y se vuelve la pieza real.
   Todo depende de un solo valor, de 0 (hoja en blanco) a 1 (pieza), así se puede ir y volver.
   WebGL2 sin librerías. La usan la tarjeta de la portada (idea.js) y la ficha del catálogo (ficha.js).
   Las imágenes las arman fuente/tools/dibujo.py (trazadas a mano) y fuente/tools/crayon.py (el resto). */
"use strict";
window.magoEscena = ({canvas, crayon, root = "", time = 6800, spread = .59, quiet, onframe = () => {}, onland = () => {}, onuse = () => {}, onlost = () => {}, tap}) => {
  const HAND = new Set(["ovni", "hamster", "calavera", "rana", "osito", "hongo"]);
  const gl = canvas.getContext("webgl2", {alpha: true, antialias: true, premultipliedAlpha: true});
  if (!gl) return null;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const part = (v, a, b) => clamp((v - a) / (b - a));
  const ease = x => x * x * (3 - 2 * x);
  const GRID = 150, BITS = 54;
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

  let programs, meshes, paper, item, value = 0, ready = false, turn = 0, speed = 0, frame = 0, held = null, wanted = 0, slow = 0, sharp = 2;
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
    const img = new Image(); img.src = root + "assets/" + name + ".webp"; await img.decode(); return img;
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
    if (!sets.has(id)) sets.set(id, Promise.all(["dibujo", "datos", "pieza"].map(k => picture((HAND.has(id) ? "idea/" : "crayon/") + id + "-" + k))).then(([art, data, real]) =>
      ({...route(data, art), art: texture(art, false), data: texture(data, false), real: texture(real, true)})));
    const it = sets.get(id);
    sets.delete(id); sets.set(id, it); it.catch(() => sets.delete(id));
    if (sets.size > 8) { const [old, gone] = sets.entries().next().value; sets.delete(old); gone.then(s => { if (s !== item) for (const k of ["art", "data", "real"]) gl.deleteTexture(s[k]); }, () => {}); }
    return it;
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
      const side = canvas.clientWidth / (2 * spread), x = a[0] + (b[0] - a[0]) * k - .5, y = .5 - a[1] - (b[1] - a[1]) * k, q = i => world[i] * x + world[4 + i] * y + world[12 + i];
      const X = (.5 + q(0) / q(3) * spread + out * .5) * side, Y = (.5 - q(1) / q(3) * spread + out * .4) * side;
      crayon.style.color = a[2];
      crayon.style.transform = `translate(-52%,-3%) translate(${X}px,${Y}px) rotate(${-38 + x * 16}deg)`;
    }
  }

  function show(v) { value = clamp(v); onframe(value); paint(); }
  function stop() { cancelAnimationFrame(frame); frame = 0; }
  function play() {
    stop(); turn = speed = 0;
    if (quiet()) return show(1);
    let last;
    show(0);
    const step = now => {
      const gap = now - (last ?? now), before = value; last = now;
      if (gap > 45 && ++slow === 8) sharp = 1;            // equipo lento: menos resolución, mismo ritmo
      show(value + Math.min(120, gap) / time);            // si la pestaña se frena, no salta
      if (before < .72 && value >= .72) onland();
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

  canvas.addEventListener("pointerdown", e => {
    if (!ready || e.button) return;
    held = {x: e.clientX, from: turn, at: e.timeStamp, moved: false, last: e.clientX};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!held) return;
    const dx = e.clientX - held.x;
    if (!held.moved && Math.abs(dx) < 6) return;
    if (!held.moved) { held.moved = true; stop(); onuse(); held.from = turn; if (value < 1) show(1); }
    const wide = canvas.clientWidth, dt = Math.max(1, e.timeStamp - held.at) / 1000;
    speed = clamp((e.clientX - held.last) / wide * 2.6 / dt, -6, 6); held.last = e.clientX; held.at = e.timeStamp;
    turn = .6 * Math.tanh((held.from + dx / wide * 2.6) / .6); paint();
  });
  canvas.addEventListener("pointerup", () => { const h = held; held = null; if (h) h.moved ? settle() : (tap || play)(); });
  canvas.addEventListener("pointercancel", () => { const h = held; held = null; if (h?.moved) settle(); });

  /* Trae una pieza. Devuelve false si mientras tanto se pidió otra. */
  async function pick(id, run) {
    const mine = ++wanted;
    await begin();
    const next = await load(id);
    if (mine !== wanted) return false;
    stop(); item = next; ready = true; turn = speed = 0;
    run ? play() : show(quiet() ? 1 : value);
    return true;
  }
  const cancel = () => { wanted++; stop(); held = null; turn = speed = 0; };
  let begun;
  const begin = () => begun ??= (async () => {
    programs = {sheet: program(SHEET), piece: program(PIECE), dust: program(DUST)};
    meshes = {sheet: grid(24), piece: grid(GRID), dust: bits()};
    paper = texture(await picture("idea/papel"), false);
  })();
  canvas.addEventListener("webglcontextlost", () => { cancel(); ready = false; crayon.style.visibility = "hidden"; onlost(); });
  new ResizeObserver(() => { if (!frame) paint(); }).observe(canvas);
  return {pick, play, show, stop, cancel, begin, seek: v => { stop(); turn = speed = 0; show(v); }, busy: () => !!frame && value < 1, value: () => value, ready: () => ready, ease, part};
};
