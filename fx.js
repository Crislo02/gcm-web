/* GCM · animaciones e interacciones (versión 02). No toca la lógica de la tienda. */
(function () {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- Pantalla de carga (una vez por visita) ----------
  if (!reduce) {
    let seen = false; try { seen = sessionStorage.getItem("gcmLoader"); sessionStorage.setItem("gcmLoader", "1"); } catch (e) { /* */ }
    if (!seen) {
      const l = document.createElement("div");
      l.className = "loader"; l.innerHTML = `<img src="img/logo.webp" alt=""><i></i>`;
      document.body.appendChild(l);
      const done = () => { l.classList.add("out"); setTimeout(() => l.remove(), 1000); };
      const t0 = Date.now();
      window.addEventListener("load", () => setTimeout(done, Math.max(0, 1150 - (Date.now() - t0))));
      setTimeout(done, 3200);
    }
  }

  // ---------- Barra de progreso y encabezado ----------
  const bar = document.createElement("div"); bar.className = "scroll-bar"; document.body.appendChild(bar);
  const head = $("#head");
  let ticking = false;
  function onScroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    head.classList.toggle("scrolled", scrollY > 40);
    ticking = false;
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---------- Revelado al hacer scroll ----------
  const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: .08 }) : null;
  function splitWords(el) {
    if (el.dataset.split) return; el.dataset.split = "1";
    const txt = el.textContent; el.setAttribute("aria-label", txt);
    el.innerHTML = txt.split(/(\s+)/).map((w, i) => /\s+/.test(w) ? w : `<span class="w" aria-hidden="true"><span style="--i:${i / 2}">${w.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span></span>`).join("");
    el.classList.add("split");
  }
  function prepare(root) {
    if (reduce || !io) return;
    $$(".sec-head h2, .cat-hero h1, .cat-plain h1, .page h1, .pd-info h1", root).forEach(h => { splitWords(h); io.observe(h); });
    $$(".grid", root).forEach(g => $$(".item", g).forEach((it, i) => { if (it.classList.contains("rv")) return; it.classList.add("rv"); it.style.setProperty("--d", (i % 6) * 70); io.observe(it); }));
    $$(".cat-tile, .promo-tile", root).forEach((t, i) => { if (t.classList.contains("rv")) return; t.classList.add("rv"); t.style.setProperty("--d", i * 80); io.observe(t); });
    $$(".services-row > *, .ccard, .steps li, .brands .marquee, .ig-row, .acc, .desc, .tools, .chips", root).forEach((t, i) => { if (t.classList.contains("rv")) return; t.classList.add("rv"); t.style.setProperty("--d", (i % 4) * 90); io.observe(t); });
    $$(".pd-main-sec .gal, #pdRoot .gal", root).forEach(g => { if (g.classList.contains("rv-scale")) return; g.classList.add("rv-scale"); io.observe(g); });
  }
  const app = $("#app");
  new MutationObserver(() => prepare(app)).observe(app, { childList: true, subtree: true });
  prepare(document);

  // ---------- Un solo manejador de mouse, como máximo una vez por cuadro ----------
  const moveFns = [];
  const onMove = f => moveFns.push(f);
  if (fine && !reduce) {
    let last = null, queued = false;
    document.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      last = e; if (queued) return; queued = true;
      requestAnimationFrame(() => { queued = false; moveFns.forEach(f => f(last)); });
    }, { passive: true });
  }

  // ---------- Tarjetas: inclinación 3D y brillo que sigue al cursor ----------
  if (fine && !reduce) {
    let cur = null;
    onMove(e => {
      const it = e.target.closest && e.target.closest(".item");
      if (cur && cur !== it) { cur.style.transform = ""; cur.classList.remove("tilting"); cur = null; }
      if (!it) return;
      cur = it; it.classList.add("tilting");
      const r = it.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      it.style.setProperty("--mx", x * 100 + "%"); it.style.setProperty("--my", y * 100 + "%");
      it.style.transform = `translateY(-8px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 11}deg)`;
    });
    document.addEventListener("pointerleave", () => { if (cur) { cur.style.transform = ""; cur = null; } });
  }

  // ---------- Botones magnéticos ----------
  if (fine && !reduce) {
    const SEL = ".cart-btn, .wa-float, .btn-gold:not(:disabled), .slide .btn-dark, .arrows button, .slider .ctrls button, .foot .ig";
    let mag = null;
    onMove(e => {
      const b = e.target.closest && e.target.closest(SEL);
      if (mag && mag !== b) { mag.style.transform = ""; mag = null; }
      if (!b) return;
      mag = b; b.classList.add("magnetic");
      const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const k = r.width > 200 ? .08 : .3;
      b.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    });
  }

  // ---------- Carrusel: leve paralaje con el mouse ----------
  if (fine && !reduce) {
    onMove(e => {
      const s = e.target.closest && e.target.closest("#slider"); if (!s) return;
      const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      const img = $(".slide.on img", s); if (img) img.style.translate = `${x * -18}px ${y * -12}px`;
    });
  }

  // ---------- Ficha: lupa al pasar el mouse por la foto ----------
  if (fine && !reduce) {
    onMove(e => {
      const g = e.target.closest && e.target.closest(".gal-main");
      $$(".gal-main.zoom").forEach(x => { if (x !== g) x.classList.remove("zoom"); });
      if (!g || e.target.closest("button")) { if (g) g.classList.remove("zoom"); return; }
      const r = g.getBoundingClientRect();
      g.style.setProperty("--zx", ((e.clientX - r.left) / r.width) * 100 + "%"); g.style.setProperty("--zy", ((e.clientY - r.top) / r.height) * 100 + "%");
      g.classList.add("zoom");
    });
    document.addEventListener("click", e => { if (e.target.closest("[data-img], [data-imgstep]")) setTimeout(() => { const i = $(".gal-main > img"); if (i) i.classList.add("swap"); }); }, true);
  }

  // ---------- Volar al carrito ----------
  let src = null;
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-add], [data-quick]"); if (!b) return;
    const item = b.closest(".item"); const img = item ? $(".item-ph img", item) : $(".gal-main > img", b.closest(".pd") || document);
    src = img ? { r: img.getBoundingClientRect(), s: img.currentSrc || img.src } : null;
  }, true);
  document.addEventListener("gcm:add", () => {
    const cart = $("#cartBtn");
    cart.classList.remove("bump"); void cart.offsetWidth; cart.classList.add("bump");
    if (!src || reduce || !src.r.width) return;
    const f = document.createElement("img"); f.className = "fly"; f.src = src.s;
    const sz = Math.min(src.r.width, 160);
    Object.assign(f.style, { left: src.r.left + (src.r.width - sz) / 2 + "px", top: src.r.top + (src.r.height - sz) / 2 + "px", width: sz + "px", height: sz + "px" });
    document.body.appendChild(f);
    const c = cart.getBoundingClientRect();
    requestAnimationFrame(() => {
      const dx = c.left + c.width / 2 - (parseFloat(f.style.left) + sz / 2), dy = c.top + c.height / 2 - (parseFloat(f.style.top) + sz / 2);
      f.style.transform = `translate(${dx}px, ${dy}px) scale(.12) rotate(18deg)`; f.style.opacity = ".2";
    });
    setTimeout(() => f.remove(), 850); src = null;
  });
})();
