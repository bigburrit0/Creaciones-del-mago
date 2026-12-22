(() => {
  "use strict";
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const { products, names, featured, models } = JSON.parse($("#data").textContent);
  const byId = new Map(products.map(p => [p.id, p]));
  const base = document.body.dataset.root;
  const initialFamily = document.body.dataset.family;
  const home = !initialFamily;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const whatsapp = message => "https://wa.me/59892104419?text=" + encodeURIComponent(message);
  const search = $(".search input");
  const grid = $(".products");
  const quick = $("#quick");
  const bag = $("#pedido");
  const chess = $("#chess");
  let family = initialFamily || "todos";
  let limit = home ? 6 : 12;
  let results = [];
  let shelf = "";
  $(".shelves").onclick = e => {
    const btn = e.target.closest("[data-shelf]");
    if (!btn) return;
    shelf = shelf === btn.dataset.shelf ? "" : btn.dataset.shelf;
    mago.reflow(grid, resetLimit);
  };
  let active;
  let photo = 0;

  // Los controles responden al teclado sin esperar animaciones.
  window.addEventListener("keydown", () => document.body.classList.add("keys"), true);
  window.addEventListener("pointerdown", () => document.body.classList.remove("keys"), true);
  const mago = window.mago;
  const animate = mago.can;

  const menu = $(".burger");
  function toggleMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    $("#nav").classList.toggle("expanded", open);
  }
  menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && $("#nav").classList.contains("expanded")) {
      toggleMenu(false);
      menu.focus();
    }
  });

  function onSwipe(surface, change) {
    let start;
    surface.addEventListener("touchstart", e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    surface.addEventListener("touchend", e => {
      if (!start || e.touches.length) return;
      const end = e.changedTouches[0];
      const delta = end.clientX - start.clientX;
      if (Math.abs(delta) > 48 && Math.abs(delta) > 1.5 * Math.abs(end.clientY - start.clientY)) {
        change(delta < 0 ? 1 : -1);
      }
      start = null;
    }, {passive:true});
  }

  if (home) {
    const atelier = $(".atelier");
    const power = $(".lamp-switch");
    let model = 0;
    function choose(index) {
      const before = model;
      model = (index + models.length) % models.length;
      const current = models[model];
      atelier.dataset.model = current.id;
      const vase=$('#pair-link');
      if(vase)vase.href='talleres/florero/#pareja='+current.id;
      $$(".lamp").forEach((el, i) => el.classList.toggle("active", i === model));
      $$("[data-model]", $(".dots")).forEach((el, i) => el.setAttribute("aria-pressed", String(i === model)));
      $("#model-name").textContent = current.name;
      $(".lamp-cta").href = current.url;
      $(".lamp-cta").title = current.details + " Abrir el editor con este diseño.";
      if (model !== before) mago.print($(".lamp-art"));
    }
    $$("[data-step]").forEach(b => b.onclick = () => choose(model + Number(b.dataset.step)));
    $$(".dots button").forEach((b,i) => b.onclick = () => choose(i));
    power.onclick = () => {
      const isOff = atelier.classList.toggle("off");
      power.setAttribute("aria-pressed", String(!isOff));
      power.title = isOff ? "Prender la lámpara" : "Apagar la lámpara";
    };
    onSwipe(atelier, step => choose(model + step));
    choose(0);
  }

  // El pedido se resuelve contra el catálogo completo, incluidas las piezas de otras familias.
  const key = "mago-pedido-v1";
  const note = $("textarea", bag);
  function readBag() {
    try {
      const list = JSON.parse(localStorage.getItem(key) || "[]");
      const known = new Map();
      for (const item of list) {
        const p = byId.get(item?.id);
        if (p) known.set(p.id, { id:p.id, n:p.name, qty: Math.min(99, Math.max(1, parseInt(item.qty, 10) || 1)) });
      }
      return [...known.values()];
    } catch { return []; }
  }
  let order = readBag();
  try { note.value = localStorage.getItem(key+"-nota") || ""; } catch {}
  const inOrder = id => order.find(entry => entry.id === id);

  const preview = $("[data-msg]");
  // El mostrador con el mensaje a la vista está solo en la portada.
  const emptyMessage = preview?.textContent;
  const hint = $("[data-say]");
  const copy = $("[data-copy]");
  if (copy) copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      copy.textContent = "Número copiado";
    } catch {
      const r = document.createRange();
      r.selectNodeContents($(".phone"));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(r);
      copy.textContent = "Seleccionado para copiar";
    }
  };
  const pause = $(".pause-lab");
  if (pause) pause.onclick = () => {
    pause.textContent = $(".lab").classList.toggle("still") ? "Reanudar animación" : "Pausar animación";
  };
  if ($(".temple-art") && "IntersectionObserver" in window && animate()) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("printing");
        observer.disconnect();
      }
    }, {threshold:0.28});
    observer.observe($(".temple-art"));
  }
  function updateMessage() {
    const lines = order.map(o => "- " + o.qty + " × " + byId.get(o.id).line);
    $("#whatsapp").href = whatsapp(["Hola, me gustaría cotizar estas piezas en 3D.", ...lines,
      note.value.trim(), "¿Me pasás precio y para cuándo estarían?"].filter(Boolean).join("\n"));
    if (!preview) return;
    preview.textContent = lines.length ? new URL($("#whatsapp").href).searchParams.get("text") : emptyMessage;
    $("[data-wa-order]").href = whatsapp(preview.textContent);
  }
  note.oninput = () => {
    try { localStorage.setItem(key+"-nota",note.value); } catch {}
    updateMessage();
  };

  function syncOrder() {
    const count = order.reduce((total,item) => total + item.qty, 0);
    if (landing) { landing = count; }
    else mago.roll($(".order b"), count);
    $(".order").setAttribute("aria-label","Mi pedido, " + count + (count===1?" pieza":" piezas"));
    for (const card of grid.children) {
      const button = $(".pick",card);
      const on = !!inOrder(card.dataset.id);
      button.setAttribute("aria-pressed",String(on));
      button.setAttribute("aria-label",(on ? "Quitar del pedido " : "Agregar al pedido ") + byId.get(card.dataset.id).name);
      button.textContent = on ? "✓ En mi pedido" : "+ Lo quiero";
    }
    if (active) {
      const on = !!inOrder(active.id);
      $("#add").textContent = on ? "Quitar del pedido" : "Agregar al pedido";
      $(".check-order").hidden = !count;
    }
    if (hint) hint.textContent = count ? hint.dataset.full : hint.dataset.empty;
    $(".dialog__inv")?.replaceChildren(...order.map(o => {
      const button = document.createElement("button");
      const img = new Image();
      img.alt = "Quitar " + o.n + " del pedido";
      img.src = base+"mini/"+o.id+".webp";
      button.append(img);
      button.onclick = () => {
        toggleItem(byId.get(o.id));
        ($(".dialog__inv button") || $("[data-wa-order]")).focus({preventScroll:true});
      };
      return button;
    }));
    updateMessage();
  }

  function renderBag() {
    const rows = $("#rows");
    $(".order-info").hidden = !order.length;
    if (!order.length) {
      rows.innerHTML = '<div class="chest"><svg viewBox="0 0 16 12" aria-hidden="true" shape-rendering="crispEdges">' +
        '<path fill="#211535" d="M2 0h12v1h1v4h1v7H0V5h1V1h1z"/><path fill="#8a4b2b" d="M2 1h12v3H2z"/><path fill="#0c0619" d="M1 5h14v2H1z"/>' +
        '<path fill="#b5673a" d="M1 7h14v4H1z"/><path fill="#ffbb48" d="M3 1h1v3H3zM12 1h1v3h-1zM3 7h1v4H3zM12 7h1v4h-1zM7 6h2v3H7z"/></svg>' +
        '<p>El cofre está vacío. Tocá «Lo quiero» en las piezas que te gusten.</p><div>' +
        ["ajedrez","autos","clickers"].map(f => '<a href="'+base+'catalogo/'+f+'/">'+names[f]+'</a>').join("") + '</div></div>';
      return;
    }
    rows.replaceChildren(...order.map(o => {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.id = o.id;
      row.innerHTML = '<img width="64" height="64" alt=""><b></b>' +
        '<div class="qty"><button data-by="-1">−</button><span></span><button data-by="1">+</button></div>' +
        '<button data-by="0" class="remove">Quitar</button>';
      $("img",row).src = base+"mini/"+o.id+".webp";
      $("b",row).textContent = o.n;
      $("span",row).textContent = o.qty;
      const buttons = $$("button",row);
      buttons.forEach((b,i)=>b.setAttribute("aria-label",["Restar una pieza de ","Sumar una pieza de ","Quitar "][i]+o.n));
      buttons[0].disabled = o.qty <= 1;
      buttons[1].disabled = o.qty >= 99;
      return row;
    }));
  }

  let landing = 0;
  let timeout;
  function saveBag(message) {
    try { localStorage.setItem(key, JSON.stringify(order)); }
    catch { message += " Disponible durante esta visita."; }
    syncOrder();
    if (bag.open) {
      $("#change").textContent = message;
      mago.rows($("#rows"), renderBag);
    } else if (!quick.open) {
      const notice = $(".notice");
      notice.textContent = message;
      notice.classList.add("show");
      clearTimeout(timeout);
      timeout = setTimeout(() => notice.classList.remove("show"),2200);
    }
  }

  function toggleItem(product) {
    const remove = !!inOrder(product.id);
    if (remove) order = order.filter(o=>o.id!==product.id);
    else order.push({id:product.id,n:product.name,qty:1});
    saveBag(product.name+(remove?" se quitó del pedido.":" se agregó al pedido."));
  }

  function openOrder() {
    $(".notice").classList.remove("show");
    quick.close();
    $("#change").textContent = "";
    renderBag();
    bag.showModal();
  }
  $(".order").onclick = openOrder;
  $(".check-order").onclick = openOrder;
  $(".continue").onclick = () => {
    bag.close();
    if (!$("#catalogo").matches(":focus-within") && $("#catalogo").getBoundingClientRect().top > 120) {
      $("#catalogo").scrollIntoView();
    }
  };
  $("#rows").onclick = e => {
    const button = e.target.closest("button");
    if (!button) return;
    const row = button.closest(".row");
    const item = inOrder(row.dataset.id);
    const by = Number(button.dataset.by);
    if (!by) {
      toggleItem(byId.get(item.id));
      $(".close",bag).focus();
      return;
    }
    item.qty += by;
    saveBag(item.n + ", cantidad " + item.qty);
    const nextRow = $$('.row',bag).find(r=>r.dataset.id===item.id);
    const nextButton = $('button[data-by="'+by+'"]',nextRow);
    (nextButton.disabled ? $(".remove",nextRow) : nextButton).focus({preventScroll:true});
  };

  window.addEventListener("storage", e => {
    if (e.key === key || !e.key) {
      order = readBag();
      syncOrder();
      if (bag.open) renderBag();
    }
    if(e.key===key+"-nota" && document.activeElement !== note) {
      note.value = e.newValue || "";
      updateMessage();
    }
  });

  // Ventanas nativas para foco, Escape y navegación con teclado.
  for (const dialog of $$("dialog")) {
    const close = () => dialog === quick ? closeQuick() : dialog.close();
    $(".close",dialog).onclick = close;
    dialog.addEventListener("click", e => {
      const box = dialog.getBoundingClientRect();
      if (e.target === dialog && (e.clientX < box.left || e.clientX > box.right ||
          e.clientY < box.top || e.clientY > box.bottom)) close();
    });
  }
  const config = $("form",chess);
  config.elements.dos.value = "Dorado";
  function craft() {
    const {juego,uno,dos,tablero} = config.elements;
    $("#chess-wa").href = whatsapp(["Hola, quiero un ajedrez.",juego.selectedOptions[0].text,
      uno.value+" contra "+dos.value,tablero.value,"¿Me pasás precio y fecha?"].join("\n"));
  }
  config.onchange = craft;
  $$("[data-chess]").forEach(button=>button.onclick = () => {
    quick.close();
    if (button.dataset.chess) config.elements.juego.value = button.dataset.chess;
    craft();
    chess.showModal();
  });

  function showPhoto(index, dir = 0) {
    const gallery = active.gallery;
    photo = (index + gallery.length) % gallery.length;
    const [file, label] = gallery[photo];
    const img = $("#full");
    if (dir) mago.prisms(img, base + file, dir);
    else { $(".prismas")?.remove(); img.src = base + file; }
    img.alt = active.name + (label ? " · "+label : "");
    magoFicha.photo(file, photo === 0, dir ? 900 : 480);
    $("#caption").textContent = label;
    $("#photo-count").textContent = (photo+1) + " / " + gallery.length;
    $$(".display .prev, .display .after, #photo-count").forEach(b=>b.hidden=gallery.length<2);
  }

  // La foto de la tarjeta que corresponde a la ficha, si está a la vista.
  const cardPhoto = () => active && $('.item[data-id="'+active.id+'"] .photo img', grid);
  function openQuick(product) {
    active = product;
    mago.travel(cardPhoto, () => $("#full"), () => inspect(product));
  }
  function closeQuick() {
    const same = photo === 0;
    magoFicha.close();
    mago.travel(() => same && cardPhoto() && $("#full"), cardPhoto, () => quick.close());
  }
  function inspect(product, dir = 0) {
    $(".notice").classList.remove("show");
    active = product;
    $("#quick-name").textContent = product.name;
    const build = [...config.elements.juego.options].some(o=>o.value===product.id);
    const designer = build ? "" : product.id==="garaje"?"garaje":product.family==="ajedrez"&&product.id!=="domino"?"ajedrez":
      product.name.toLowerCase().includes("llavero")?"llavero":"";
    $("#design-link").hidden = !designer;
    if(designer) $("#design-link").href=base+"talleres/"+designer+"/";
    $("#section-name").textContent = names[product.family];
    $("#description").textContent = product.desc;
    $("#photo-type").textContent = (product.mine ? "Impresa por mí." : "Imagen de referencia del modelo.") + " Le cambié el fondo a la foto; la pieza es la misma. El dibujo sale de esa foto.";
    $("#build").hidden = !build;
    $("#build").dataset.chess = product.id;
    $(".browse").hidden = results.length < 2 || !results.includes(product);
    showPhoto(0, dir);
    if (dir) mago.slide([$("#section-name"), $("#quick-name"), $("#description")], dir);
    syncOrder();
    if (!quick.open) quick.showModal();
    quick.scrollTop = 0;
  }
  function browse(step) {
    const i = results.indexOf(active);
    inspect(results[(i+step+results.length)%results.length], step);
  }
  $("#add").onclick = () => {
    const adding = !inOrder(active.id);
    const { id } = active;
    toggleItem(active);
    if (adding) mago.cubes($("#full"), id, $(".check-order"), quick, () => mago.bump($(".check-order")));
  };
  $(".prev").onclick = () => showPhoto(photo-1, -1);
  $(".after").onclick = () => showPhoto(photo+1, 1);
  $("#previous-product").onclick = () => browse(-1);
  $("#next-product").onclick = () => browse(1);
  quick.onkeydown = e => {
    if (!["ArrowLeft","ArrowRight"].includes(e.key)) return;
    const step = e.key === "ArrowRight" ? 1 : -1;
    if (active.gallery.length>1) showPhoto(photo+step, step);
    else if (results.length>1) browse(step);
  };
  onSwipe($(".display"), step => {
    if (active.gallery.length>1) showPhoto(photo+step, step);
    else if (results.length>1) browse(step);
  });
  function flyToOrder(card) {
    const badge = $(".order b");
    // El contador cambia recién cuando llegan los cubos.
    mago.cubes($(".photo",card), card.dataset.id, badge, document.body, () => {
      landing = 0;
      mago.roll(badge, order.reduce((total,item) => total + item.qty, 0));
      mago.bump(badge);
    });
  }
  grid.onclick = e => {
    const card = e.target.closest(".item");
    if (!card) return;
    const product = byId.get(card.dataset.id);
    if (e.target.closest(".pick")) {
      const adding = animate() && !inOrder(product.id);
      if (adding) landing = 1;
      toggleItem(product);
      if (adding) flyToOrder(card);
    }
    if (e.target.closest(".open") && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      openQuick(product);
    }
  };

  function newCard(p) {
    const item = document.createElement("article");
    item.className = "item";
    item.id = "pieza-"+p.id;
    item.dataset.id = p.id;
    item.innerHTML = '<a class="open"><div class="photo"><img width="600" height="600" loading="lazy"><span class="seal"></span><span class="count"></span></div><h3></h3></a><p></p><button class="pick"></button>';
    $("a",item).href = base+"catalogo/"+p.family+"/#pieza-"+p.id;
    const img = $("img",item);
    img.src = base+"assets/p/"+p.id+".webp";
    img.srcset = base+"mini/"+p.id+".webp 320w, "+img.src+" 600w";
    img.sizes = "(max-width:700px) 46vw, 32vw";
    img.alt = p.name;
    const seal = $(".seal",item);
    seal.classList.toggle("own", p.mine);
    seal.textContent = p.mine ? "Impresa por mí" : "Imagen de referencia";
    const count = $(".count",item);
    count.textContent = p.gallery.length+" fotos";
    count.hidden = p.gallery.length<2;
    $("h3",item).textContent = p.name;
    $("p",item).textContent = p.desc;
    return item;
  }

  const cards = new Map([...grid.children].map(card=>[card.dataset.id,card]));
  function showProducts() {
    const query = search.value.trim();
    const showcase = home && !query && family==="todos";
    const folded = query.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const lampMatch = /\b(lampar[\w]*|luminarias?|pantallas?|iluminacion|luna en espiral|colmena)\b/.test(folded);
    $("#lamp-result").hidden = !lampMatch;
    const match=[
      ['garaje','Armá tu garaje 1:64',/\b(garage|garaje|exhibidor|autitos|hot wheels|1:64)/],
      ['litofania','Probá tu foto a contraluz',/\b(litofan|foto|contraluz)/],
      ['llavero','Diseñá un llavero',/\b(llavero|nombre)/],
      ['florero','Diseñá tu florero',/\b(florero|jarron)/],
      ['ajedrez','Probá el tamaño de las piezas',/\b(ajedrez|chess|peon)/],
      ['podio','Personalizá medallas',/\b(medalla|torneo|podio|trofeo)/],
      ['maceta','Armá una cubremaceta',/\b(maceta|cubremaceta)/],
      ['pasacables','Probá el pasacables',/\b(cable|pasacable)/],
      ['cajon','Diseñá un organizador',/\b(organizador|cajon|bandeja)/],
      ['rambla','Creá un cuadro en relieve',/\b(rambla|cuadro|paisaje)/]
    ].find(([,,test])=>test.test(folded));
    $('#found-tool').hidden=!match;
    if(match){
      const link=$('#found-tool a');link.href=base+'talleres/'+match[0]+'/';
      link.textContent=match[1];
    }
    results = buscarProductos(products, query, family);
    if (shelf) results = results.filter(p=>p.group===shelf);
    for(const group of $$(".shelf")) {
      group.hidden = !!query || group.dataset.parent !== family;
      const btn = $("button",group);
      if (btn) {
        const on = btn.dataset.shelf===shelf;
        btn.setAttribute("aria-pressed", String(on));
        btn.textContent = on ? "Mostrar ambos estantes" : "Ver solo este estante";
      }
    }
    if (showcase) {
      const first = featured.map(id=>byId.get(id));
      results = first.concat(results.filter(p=>!featured.includes(p.id)));
    }
    const visible = results.slice(0,limit);
    const nodes = visible.map(p => {
      if (!cards.has(p.id)) cards.set(p.id,newCard(p));
      return cards.get(p.id);
    });
    grid.replaceChildren(...nodes);
    const count = results.length;
    const visibleCount = visible.length;
    const status = $("#status");
    status.textContent = !count ? (lampMatch ? "Encontré el taller de lámparas." : match ? "Podés diseñarlo en el taller." : "No encontré coincidencias.") :
      visibleCount === count ? count + (count===1 ? " pieza" : " piezas") : visibleCount+" de "+count+" piezas";
    $("#reset").hidden = !query && family==="todos";
    $$(".filters a").forEach(a => {
      if (family===a.dataset.filter) a.setAttribute("aria-current","true");
      else a.removeAttribute("aria-current");
    });
    $(".empty").hidden = !!count || lampMatch || !!match;
    const related = $(".related");
    related.hidden = family === "todos" || family === initialFamily;
    if (!related.hidden) {
      const link = document.createElement("a");
      link.href = base+"catalogo/"+family+"/";
      link.textContent = "Ver la colección de " + names[family].toLowerCase();
      related.replaceChildren(link);
    }
    $("#lucky").disabled = !count;
    $("#next").hidden = count<=limit || showcase;
    $("#next").textContent = "Ver "+Math.min(12,count-visibleCount)+" más";
    $("#chess-shortcut").hidden = family!=="ajedrez" && !folded.includes("ajedrez");
    if (home) {
      $("#all").hidden = !showcase;
      $(".more").hidden = !showcase && count<=limit;
    }
    syncOrder();
  }
  function resetLimit() {
    limit = home && !search.value.trim() && family==="todos" ? 6 : 12;
    showProducts();
  }
  function filter(key) {
    family = key;
    shelf = "";
    search.value = "";
    if (!home && initialFamily!=="todos") {
      // El título, la guía y las migas en una página de familia identifican su colección.
      $(".catalog-title h1").textContent = family === initialFamily ? originalTitle :
        (names[family] || "Catálogo de impresión 3D");
      $(".catalog-title + p").hidden = family !== initialFamily;
    }
    resetLimit();
  }
  const originalTitle = $(".catalog-title h1")?.textContent;
  search.oninput = () => { shelf = ""; resetLimit(); };
  $("#reset").onclick = () => {if(!home && initialFamily!=="todos"){location.href=base+"catalogo/";return}mago.reflow(grid, () => filter("todos")); search.focus({preventScroll:true});};
  $(".filters").onclick = e => {
    const a = e.target.closest("a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || (!home && initialFamily!=="todos")) return;
    e.preventDefault();
    mago.reflow(grid, () => filter(a.dataset.filter));
    a.scrollIntoView({block:"nearest",inline:"nearest"});
  };
  $("#lucky").onclick = () => {
    const pool = results.length>1 ? results.filter(p=>p!==active) : results;
    if (pool.length) inspect(pool[Math.floor(Math.random()*pool.length)]);
  };
  $("#next").onclick = () => {
    const previous = limit;
    limit += 12;
    mago.reflow(grid, showProducts);
    $(".open",grid.children[previous]).focus({preventScroll:true});
  };

  function openLink() {
    const part = location.hash.slice(1);
    if (part.startsWith("pieza-")) {
      const product = byId.get(part.slice(6));
      if (!product) return;
      filter(product.family);
      limit = results.length;
      showProducts();
      document.getElementById(part).scrollIntoView({block:"center"});
      inspect(product);
    } else if (part.startsWith("estante-")) {
      const group=part.slice(8);
      const found=products.find(p=>p.group===group);
      if (!found) return;
      filter(found.family);
      shelf = group;
      resetLimit();
      $("#catalogo").scrollIntoView();
    } else if (part==="pedido") openOrder();
  }
  mago.tilt(grid);
  magoFicha.cards(grid);
  // Las versiones en píxeles se piden cuando la persona se acerca a usarlas.
  grid.addEventListener("pointerover", e => {
    const card = e.target.closest(".item");
    if (card && animate()) mago.sprite(card.dataset.id);
  });
  window.addEventListener("hashchange",openLink);
  showProducts();
  openLink();
  document.documentElement.classList.add("ready");
})();
