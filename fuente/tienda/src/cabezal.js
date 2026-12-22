/* Menú y contador del pedido en las páginas que no cargan la tienda. */
(() => {
  const bar = document.querySelector(".bar"), nav = bar.querySelector("nav"), menu = bar.querySelector(".burger");
  document.documentElement.classList.add("ready");
  const toggle = open => { menu.setAttribute("aria-expanded", open); nav.classList.toggle("expanded", open); };
  menu.onclick = () => toggle(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", e => { if (!menu.contains(e.target)) toggle(false); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && nav.classList.contains("expanded")) { toggle(false); menu.focus(); }
  });
  const count = () => {
    let n = 0;
    try { for (const o of JSON.parse(localStorage.getItem("mago-pedido-v1") || "[]")) n += Math.min(99, Math.max(1, parseInt(o.qty, 10) || 1)); } catch {}
    bar.querySelector(".order b").textContent = n;
    bar.querySelector(".order").setAttribute("aria-label", "Mi pedido, " + n + (n === 1 ? " pieza" : " piezas"));
  };
  count();
  addEventListener("storage", count);
  addEventListener("pageshow", count);
})();
