/* Animaciones de la tienda. Cada una responde a una acción y se puede interrumpir.
   Las fotos del catálogo no se animan al hacer scroll: así lo pidió el dueño. */
window.mago = (() => {
  "use strict";
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const OUT = "cubic-bezier(.23,1,.32,1)", IO = "cubic-bezier(.77,0,.175,1)";
  const spring = CSS.supports("animation-timing-function","linear(0,1)") ?
    getComputedStyle(root).getPropertyValue("--spring").trim() || OUT : OUT;
  const can = () => !root.classList.contains("quiet") && !reduced.matches && !document.body.classList.contains("keys");
  const base = document.body.dataset.root || "";
  const onScreen = r => r.bottom > 0 && r.top < innerHeight && r.width > 0;
  const wait = ms => new Promise(done => setTimeout(done, ms));

  // Cada producto tiene su versión de 32 × 32: es la materia prima de los cubos y del armado.
  const sprites = new Map();
  function sprite(id) {
    if (!sprites.has(id)) {
      const img = new Image();
      img.src = base + "assets/p/" + id + "-px.png";
      sprites.set(id, img.decode().then(() => img));
      sprites.get(id).catch(() => sprites.delete(id));
    }
    return sprites.get(id);
  }

  // Orden fijo y disperso para que las celdas se enciendan sin formar un barrido.
  const N = 16;
  const scatter = Array.from({length:N*N}, (_, i) => ((i * 97) % 251) / 251);

  function assemble(photo, id, delay = 0) {
    $$(".armado", photo).forEach(c => c.stop());
    const canvas = document.createElement("canvas");
    canvas.className = "armado";
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d");
    let frame, over = false;
    canvas.stop = () => { over = true; cancelAnimationFrame(frame); canvas.remove(); };
    ctx.fillStyle = "#f0eef3";
    ctx.fillRect(0, 0, 32, 32);
    photo.append(canvas);
    Promise.race([sprite(id), wait(260).then(() => null)]).catch(() => null).then(img => {
      if (over) return;
      if (!img) return canvas.stop();
      // El recorte copia el de la foto (cover), así los colores caen en su lugar.
      const box = photo.getBoundingClientRect(), wide = box.width / box.height;
      const sw = wide >= 1 ? 32 : 32 * wide, sh = wide >= 1 ? 32 / wide : 32;
      const small = document.createElement("canvas");
      small.width = small.height = 32;
      small.getContext("2d").drawImage(img, (32-sw)/2, (32-sh)/2, sw, sh, 0, 0, 32, 32);
      const size = 32 / N, start = performance.now() + delay;
      const step = now => {
        const p = (now - start) / 520;
        if (p >= 1) return canvas.stop();
        if (p > 0) {
          ctx.clearRect(0, 0, 32, 32);
          for (let i = 0; i < N*N; i++) {
            const x = i % N, y = i / N | 0;
            const t = scatter[i] * .28 + (N - 1 - y) / N * .22;
            if (p > t + .5) continue;
            if (p > t) ctx.drawImage(small, x*size, y*size, size, size, x*size, y*size, size, size);
            else ctx.fillRect(x*size, y*size, size, size);
          }
        }
        frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
  }

  // Filtrar: lo que queda se desliza a su lugar, lo nuevo se arma y lo que sale se desarma.
  function reflow(grid, change) {
    if (!can()) return change();
    $$(".sale").forEach(g => g.remove());
    const before = new Map([...grid.children].map(card => [card, card.getBoundingClientRect()]));
    change();
    const now = new Set(grid.children);
    let fresh = 0;
    for (const card of now) {
      const to = card.getBoundingClientRect(), from = before.get(card);
      card.getAnimations().forEach(a => a.cancel());
      if (!onScreen(to) && !(from && onScreen(from))) continue;
      if (from) {
        const x = from.left - to.left, y = from.top - to.top;
        if (x || y) card.animate([{transform:`translate(${x}px,${y}px)`}, {transform:"none"}], {duration:420, easing:IO});
      } else {
        const delay = Math.min(fresh++, 7) * 32;
        card.animate([{opacity:0, transform:"perspective(900px) translateY(26px) rotateX(-24deg)"}, {opacity:1, transform:"none"}],
          {duration:460, delay, easing:OUT, fill:"backwards"});
        assemble($(".photo", card), card.dataset.id, delay);
      }
    }
    let gone = 0;
    for (const [card, r] of before) {
      if (now.has(card) || !onScreen(r) || gone++ > 7) continue;
      const ghost = $(".photo", card).cloneNode(true);
      const pr = r.width;
      ghost.classList.add("sale");
      ghost.setAttribute("aria-hidden", "true");
      $$(".armado", ghost).forEach(c => c.remove());
      ghost.style.cssText = `position:absolute;z-index:1;pointer-events:none;width:${pr}px;left:${r.left+scrollX}px;top:${r.top+scrollY}px`;
      document.body.append(ghost);
      ghost.animate([{opacity:1, transform:"none"}, {opacity:0, transform:"perspective(900px) rotateX(38deg) scale(.86)"}],
        {duration:200, easing:OUT, fill:"forwards"}).onfinish = () => ghost.remove();
    }
  }

  // La foto se separa en cubos, de la capa de arriba hacia abajo, y cada cubo cae en el pedido.
  function cubes(from, id, target, parent = document.body, done = () => {}) {
    const box = from.getBoundingClientRect(), end = target.getBoundingClientRect();
    if (!can() || !onScreen(box)) return done();
    Promise.race([sprite(id), wait(300).then(() => null)]).catch(() => null).then(img => {
      if (!img) return done();
      const n = 11;
      const probe = document.createElement("canvas");
      probe.width = probe.height = n;
      const pc = probe.getContext("2d", {willReadFrequently:true});
      pc.drawImage(img, 0, 0, n, n);
      let data;
      try { data = pc.getImageData(0, 0, n, n).data; } catch { return done(); }
      const canvas = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
      canvas.className = "cubos";
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      parent.append(canvas);
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      const side = Math.min(box.width, box.height), cell = side / n;
      const left = box.left + (box.width - side)/2, top = box.top + (box.height - side)/2;
      const tx = end.left + end.width/2, ty = end.top + end.height/2;
      const list = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const k = (y*n + x)*4;
        if (data[k+3] < 70) continue; // el fondo no viaja, solo la pieza
        const r = data[k], g = data[k+1], b = data[k+2];
        const tint = f => `rgb(${Math.min(255,r*f)|0},${Math.min(255,g*f)|0},${Math.min(255,b*f)|0})`;
        list.push({x:left + (x+.5)*cell, y:top + (y+.5)*cell, wait:y*16 + scatter[y*n+x]*90,
          bow:(x - n/2)*13, lift:50 + scatter[(y*n+x)*2 % 250]*90, a:tint(1), l:tint(1.3), d:tint(.62)});
      }
      const life = 560, begun = performance.now(), total = life + n*16 + 90;
      let landed = false;
      const draw = now => {
        const time = now - begun;
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        for (const c of list) {
          const p = Math.min(1, Math.max(0, (time - c.wait)/life));
          if (p >= 1) continue;
          const e = p*p*(3-2*p), q = 1 - e;
          const mx = (c.x + tx)/2 + c.bow*2, my = Math.min(c.y, ty) - c.lift;
          const x = q*q*c.x + 2*q*e*mx + e*e*tx, y = q*q*c.y + 2*q*e*my + e*e*ty;
          const s = cell * (p ? .92 - e*.68 : 1), h = p ? s*.34 : 0;
          ctx.fillStyle = c.a; ctx.fillRect(x-s/2, y-s/2, s, s);
          if (h) {
            ctx.fillStyle = c.l; ctx.beginPath();
            ctx.moveTo(x-s/2,y-s/2); ctx.lineTo(x-s/2+h,y-s/2-h); ctx.lineTo(x+s/2+h,y-s/2-h); ctx.lineTo(x+s/2,y-s/2); ctx.fill();
            ctx.fillStyle = c.d; ctx.beginPath();
            ctx.moveTo(x+s/2,y-s/2); ctx.lineTo(x+s/2+h,y-s/2-h); ctx.lineTo(x+s/2+h,y+s/2-h); ctx.lineTo(x+s/2,y+s/2); ctx.fill();
          }
        }
        if (!landed && time > life + 20) { landed = true; done(); }
        if (time < total) requestAnimationFrame(draw);
        else canvas.remove();
      };
      requestAnimationFrame(draw);
    });
  }

  // El número anterior sale por arriba y el nuevo sube desde abajo.
  function roll(element, value) {
    const old = element.firstChild?.data ?? "";
    if (old === String(value)) return;
    element.textContent = value;
    if (!can()) return;
    $$("s", element).forEach(s => s.remove());
    const up = Number(value) >= Number(old) ? 1 : -1;
    const ghost = document.createElement("s");
    ghost.textContent = old;
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = "position:absolute;inset:0;display:grid;place-items:center;text-decoration:none;border-radius:inherit;background:var(--amber)";
    element.append(ghost);
    ghost.animate([{transform:"none"}, {transform:`translateY(${-100*up}%)`}], {duration:260, easing:IO}).onfinish = () => ghost.remove();
  }
  function bump(element) {
    if (can()) element.animate([{transform:"scale(1.45)"}, {transform:"none"}], {duration:620, easing:spring});
  }

  // Cartel de prismas: cada franja gira un cuarto de vuelta y muestra la foto siguiente.
  let turn = 0;
  function prisms(img, src, dir) {
    const box = img.parentNode, mine = ++turn;
    const previous = $(".prismas", box);
    const old = previous ? previous.dataset.next : img.currentSrc || img.src;
    previous?.remove();
    img.src = src;
    if (!can() || !old) return;
    const next = new Image();
    next.src = src;
    const cover = document.createElement("div");
    const width = img.clientWidth, height = img.clientHeight;
    if (!width) return;
    cover.className = "prismas";
    cover.dataset.next = next.src;
    cover.setAttribute("aria-hidden", "true");
    cover.style.height = height + "px";
    const n = width < 420 ? 6 : 8, w = width/n;
    const face = (from, i, angle) => {
      const f = document.createElement("span"), p = new Image();
      p.src = from; p.alt = "";
      p.style.cssText = `width:${width}px;height:${height}px;left:${-i*w}px`;
      f.style.transform = `rotateY(${angle}deg) translateZ(${w/2}px)`;
      f.append(p);
      return f;
    };
    const slats = Array.from({length:n}, (_, i) => {
      const s = document.createElement("i");
      s.style.transform = `translateZ(${-w/2}px)`;
      s.append(face(old, i, 0), face(next.src, i, 90*dir));
      cover.append(s);
      return s;
    });
    img.after(cover);
    Promise.race([next.decode(), wait(500)]).catch(() => {}).then(() => {
      if (mine !== turn) return;
      let last;
      slats.forEach((s, i) => {
        const a = s.animate([{transform:`translateZ(${-w/2}px) rotateY(0deg)`}, {transform:`translateZ(${-w/2}px) rotateY(${-90*dir}deg)`}],
          {duration:430, delay:(dir > 0 ? i : n-1-i)*30, easing:IO, fill:"both"});
        if (i === (dir > 0 ? n-1 : 0)) last = a;
      });
      last.onfinish = () => cover.remove();
    });
  }
  function slide(elements, dir) {
    if (!can()) return;
    elements.forEach((el, i) => el.animate([{opacity:0, transform:`translateX(${22*dir}px)`}, {opacity:1, transform:"none"}],
      {duration:300, delay:i*40, easing:OUT, fill:"backwards"}));
  }

  // Abrir y cerrar la ficha: la misma foto viaja entre la tarjeta y la ventana.
  let trip;
  function travel(from, to, change) {
    const start = from();
    if (!document.startViewTransition || !can() || !start || !onScreen(start.getBoundingClientRect())) return change();
    trip?.skipTransition();
    root.classList.add("a-ficha");
    start.style.viewTransitionName = "pieza";
    let end;
    const mine = trip = document.startViewTransition(async () => {
      start.style.viewTransitionName = "";
      change();
      end = to();
      if (end) {
        end.style.viewTransitionName = "pieza";
        await Promise.race([end.decode?.().catch(() => {}), wait(160)]);
      }
    });
    mine.ready.catch(() => {});
    mine.finished.catch(() => {}).finally(() => {
      start.style.viewTransitionName = "";
      if (end) end.style.viewTransitionName = "";
      if (trip === mine) { trip = null; root.classList.remove("a-ficha"); }
    });
  }

  // Sacar una fila del pedido: el resto cierra el hueco sin saltar.
  function rows(list, change) {
    if (!can()) return change();
    const old = new Map($$(".row", list).map(r => [r.dataset.id, r.getBoundingClientRect().top]));
    change();
    for (const row of $$(".row", list)) {
      const y = old.get(row.dataset.id) - row.getBoundingClientRect().top;
      if (y) row.animate([{transform:`translateY(${y}px)`}, {transform:"none"}], {duration:300, easing:OUT});
    }
  }

  // Reparto: las tarjetas salen de un mazo y caen en su lugar, una sola vez.
  function deal(selector, group) {
    const host = $(group);
    if (!host || !("IntersectionObserver" in window) || !can() || host.getBoundingClientRect().top < innerHeight) return;
    const cards = $$(selector, host);
    if (cards.length < 2) return;
    const area = host.getBoundingClientRect(), stacked = cards.every(c => Math.abs(c.offsetLeft - cards[0].offsetLeft) < 4);
    const plays = cards.map((card, i) => {
      const r = card.getBoundingClientRect();
      const x = stacked ? (i % 2 ? 60 : -60) : area.left + area.width/2 - r.left - r.width/2;
      const y = stacked ? 40 : Math.min(120, area.top + area.height/2 - r.top - r.height/2);
      const a = card.animate([
        {opacity:0, transform:`translate(${x}px,${y+50}px) rotate(${(i%2?1:-1)*(7+i*3)}deg) scale(.9)`},
        {opacity:1, offset:.18},
        {opacity:1, transform:"none"}], {duration:900, delay:i*85, easing:spring, fill:"backwards"});
      a.pause();
      return a;
    });
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      plays.forEach(a => can() ? a.play() : a.cancel());
    }, {rootMargin:"0px 0px -18% 0px"});
    watch.observe(host);
  }

  // La foto se inclina hacia el cursor y el brillo la recorre como filamento seda.
  function tilt(grid) {
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    let photo, frame, x = 0, y = 0, tx = 0, ty = 0;
    const paint = () => {
      frame = 0;
      x += (tx-x)*.16; y += (ty-y)*.16;
      photo.style.transform = `perspective(800px) rotateX(${(-y*11).toFixed(2)}deg) rotateY(${(x*13).toFixed(2)}deg)`;
      photo.style.setProperty("--luz", (50 + x*90 + y*24).toFixed(1) + "%");
      if (Math.abs(tx-x) + Math.abs(ty-y) > .004) frame = requestAnimationFrame(paint);
      else if (!photo.classList.contains("viva")) { photo.style.transform = ""; }
    };
    const leave = () => {
      if (!photo) return;
      photo.classList.remove("viva");
      tx = ty = 0;
      frame ||= requestAnimationFrame(paint);
    };
    grid.addEventListener("pointermove", e => {
      const over = e.target.closest(".photo");
      if (over !== photo && photo) {
        if (over) { cancelAnimationFrame(frame); frame = 0; photo.classList.remove("viva"); photo.style.transform = ""; x = y = 0; }
        else return leave();
      }
      if (!over || !can()) return;
      photo = over;
      photo.classList.add("viva");
      const r = photo.getBoundingClientRect();
      tx = (e.clientX - r.left)/r.width - .5;
      ty = (e.clientY - r.top)/r.height - .5;
      frame ||= requestAnimationFrame(paint);
    });
    grid.addEventListener("pointerleave", leave);
  }

  // Cambiar de lámpara: la boquilla sube con la última capa.
  function print(art) {
    if (!can()) return;
    let head = $(".boquilla", art);
    if (!head) {
      head = document.createElement("i");
      head.className = "boquilla";
      art.append(head);
    }
    head.getAnimations().forEach(a => a.cancel());
    const h = art.clientHeight;
    head.animate([{transform:`translateY(${h}px)`, opacity:1}, {opacity:1, offset:.95}, {transform:"none", opacity:0}],
      {duration:620, delay:220, easing:"steps(26)"});
  }

  // Del estante al taller: la mesa de trabajo es la misma en las dos páginas.
  document.addEventListener("click", e => {
    const link = e.target.closest(".go-tool");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    $$(".bench .stage").forEach(s => s.style.viewTransitionName = "");
    $(".stage", link).style.viewTransitionName = "mesa";
  });

  function $(q, p = document) { return p.querySelector(q); }
  function $$(q, p = document) { return [...p.querySelectorAll(q)]; }
  deal(".job", ".jobs");
  deal(".gcard", ".reading .gcards");
  return {can, sprite, assemble, reflow, cubes, roll, bump, prisms, slide, travel, rows, tilt, print};
})();
