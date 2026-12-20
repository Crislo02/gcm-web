/* GCM Suplementos — tienda estática con pedidos por WhatsApp */
(function () {
  "use strict";
  const C = window.CONFIG;
  let PRODS = window.PRODUCTOS.filter(p => p.visible !== false);
  let byId = Object.fromEntries(PRODS.map(p => [p.id, p]));
  const CATS = C.categorias;
  const catBy = Object.fromEntries(CATS.map(c => [c.handle, c]));
  const BASE = document.querySelector("base").getAttribute("href");
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => "$" + Number(n).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money0 = n => "$" + Math.round(n).toLocaleString("es-AR");
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const WA = String(C.whatsapp || "").replace(/\D/g, "");
  const waLink = txt => `https://wa.me/${WA}${txt ? "?text=" + encodeURIComponent(txt) : ""}`;
  const app = $("#app");

  // ---------- Precios ----------
  const transf = n => n * (1 - C.descuentoTransferencia);
  const offPct = p => p.antes && p.antes > p.precio ? Math.round((1 - p.precio / p.antes) * 100) : 0;
  const sinStock = p => p.sabores && p.sabores.length ? p.sabores.every(s => s.stock === 0) : p.stock === 0;
  const lineTotal = (p, q) => p.precio * q * (p.promoCantidad && q >= p.promoCantidad.desde ? 1 - p.promoCantidad.descuento : 1);
  function priceHTML(p) {
    return `<div class="p-transf"><b>${money(transf(p.precio))}</b>con Transferencia</div>
      <div class="p-card">Con tarjeta: ${money(p.precio)}${offPct(p) ? `<s>${money(p.antes)}</s>` : ""}</div>
      <div class="p-cuotas">${C.cuotasSinInteres} x ${money(p.precio / C.cuotasSinInteres)} sin interés</div>`;
  }
  function labelsHTML(p) {
    const l = [];
    if (p.promoCantidad && p.promoCantidad.etiqueta) l.push(`<span class="label">${esc(p.promoCantidad.etiqueta).replace(/ (COMPRANDO)/, "<br>$1")}</span>`);
    else if (offPct(p) && !sinStock(p)) l.push(`<span class="label">-${offPct(p)}%</span>`);
    return l.length ? `<div class="labels">${l.join("")}</div>` : "";
  }

  // ---------- Tarjeta ----------
  function card(p) {
    const out = sinStock(p);
    const img = (p.imagenes[0] ? `<img src="${esc(p.imagenes[0])}" alt="${esc(p.nombre)}" loading="lazy">` : "") + (p.imagenes[1] ? `<img class="alt" src="${esc(p.imagenes[1])}" alt="" loading="lazy" aria-hidden="true">` : "");
    const sab = p.sabores && p.sabores.length > 1 ? `<div class="sabores-mini">${p.sabores.map(s => `<span>${esc(s.nombre)}</span>`).join("")}</div>` : "";
    return `<div class="item"><span class="glare" aria-hidden="true"></span>
      <a href="productos/${esc(p.id)}/" data-link class="item-ph">${img}${out ? `<span class="nostock">SIN STOCK</span>` : ""}</a>
      <div class="item-body">
        <a href="productos/${esc(p.id)}/" data-link style="text-decoration:none">${labelsHTML(p)}<div class="item-name">${esc(p.nombre)}</div>${priceHTML(p)}</a>
        ${out ? "" : `<div class="item-actions">${sab}<button class="btn-outline" data-quick="${esc(p.id)}">Comprar</button></div>`}
      </div></div>`;
  }
  const grid = (list, cls = "") => list.length ? `<div class="grid ${cls}">${list.map(card).join("")}</div>` : `<div class="empty-list">No encontramos productos.</div>`;

  // ---------- Router ----------
  function path() { return decodeURIComponent(location.pathname.slice(BASE.length)).replace(/^\/+/, ""); }
  function go(href, replace) {
    const u = new URL(href, document.baseURI);
    if (u.origin !== location.origin) { location.href = href; return; }
    history[replace ? "replaceState" : "pushState"](null, "", u.pathname + u.search + u.hash);
    const run = () => { render(); window.scrollTo(0, 0); };
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(run); else run();
  }
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-link]");
    if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && a.target !== "_blank") { e.preventDefault(); closeMenu(); closeSearch(); go(a.getAttribute("href")); }
  });
  window.addEventListener("popstate", render);

  function render() {
    const p = path().replace(/\/$/, ""), parts = p.split("/").filter(Boolean);
    const q = new URLSearchParams(location.search);
    let title = C.nombre;
    if (!parts.length) { home(); }
    else if (parts[0] === "productos" && parts[1]) { const pr = byId[parts[1]]; if (pr) { product(pr); title = pr.nombre + " | " + C.nombre; } else notFound(); }
    else if (parts[0] === "productos") { listing({ titulo: "Productos", lista: PRODS }); title = "Productos | " + C.nombre; }
    else if (parts[0] === "search") { const s = q.get("q") || ""; listing({ titulo: `Resultados para "${s}"`, lista: search(s) }); title = "Buscar | " + C.nombre; }
    else if (parts[0] === "contacto") { contact(); title = "Contacto | " + C.nombre; }
    else if (parts[0] === "como-comprar") { howTo(); title = "¿Cómo comprar? | " + C.nombre; }
    else if (catBy[parts[0]]) { const c = catBy[parts[0]]; listing({ titulo: c.nombre, cat: c, lista: PRODS.filter(x => x.categorias.includes(c.handle)) }); title = c.nombre + " | " + C.nombre; }
    else notFound();
    document.title = title;
    track("PageView");
  }
  function notFound() {
    app.innerHTML = `<div class="wrap page"><h1>No encontramos esta página</h1><p>Puede que el producto ya no esté disponible.</p><p><a class="btn-gold" style="display:inline-block;width:auto;padding:12px 28px" href="productos/" data-link>Ver todos los productos</a></p></div>`;
  }

  // ---------- Inicio ----------
  function home() {
    const slides = C.slider.map(s => `<a class="slide" href="${esc(s.link)}" data-link><picture><source media="(max-width: 767px)" srcset="${esc(s.cel)}"><img src="${esc(s.pc)}" alt="Promo GCM"></picture><span class="btn-dark">Comprar</span></a>`).join("");
    const catTiles = CATS.filter(c => c.tile).map(c => `<a class="cat-tile" href="${esc(c.handle)}/" data-link aria-label="${esc(c.nombre)}"><picture><source media="(max-width: 767px)" srcset="img/categorias/cat-${esc(c.tile)}-cel.webp"><img src="img/categorias/cat-${esc(c.tile)}-pc.webp" alt="${esc(c.nombre)}" loading="lazy"></picture></a>`).join("");
    const dest = C.destacados.map(id => byId[id]).filter(Boolean);
    const ofer = C.ofertas.map(id => byId[id]).filter(Boolean);
    const main = byId[C.productoPrincipal];
    const promos = C.promos && C.promos.banners.length ? `<section class="sec"><div class="wrap"><div class="sec-head"><h2>${esc(C.promos.titulo)}</h2></div>
      <div class="rail">${C.promos.banners.map(b => `<a class="promo-tile" href="${esc(b.link)}" data-link><picture><source media="(max-width: 767px)" srcset="${esc(b.cel)}"><img src="${esc(b.pc)}" alt="Promo" loading="lazy"></picture><span class="btn-ghost">Comprar</span></a>`).join("")}</div></div></section>` : "";
    app.innerHTML = `
      <section class="slider" id="slider"><div class="slides">${slides}</div>
        <div class="ctrls"><button data-sl="-1" aria-label="Anterior">${svgL}</button><button data-sl="1" aria-label="Siguiente">${svgR}</button></div></section>
      <div class="dots" id="dots">${C.slider.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</div>
      <section class="sec"><div class="wrap"><div class="sec-head"><h2>Categorías</h2><div class="arrows"><button data-rail="-1" aria-label="Anterior">${svgL}</button><button data-rail="1" aria-label="Siguiente">${svgR}</button></div></div>
        <div class="rail" id="catRail">${catTiles}</div></div></section>
      ${dest.length ? `<section class="sec sec-white"><div class="wrap"><div class="sec-head"><h2>Destacados</h2></div>${grid(dest)}</div></section>` : ""}
      ${main ? `<section class="sec pd-main-sec"><div class="wrap" id="mainProduct"></div></section>` : ""}
      <section class="brands"><div class="wrap"><div class="sec-head"><h2>Marcas que trabajamos</h2></div><div class="marquee"><div class="marquee-track">${[0, 1].map(k => C.marcas.map(m => `<img src="${esc(m)}" alt="${k ? "" : "Marca"}" loading="lazy">`).join("")).join("")}</div></div></div></section>
      ${ofer.length ? `<section class="sec sec-ofertas"><div class="wrap"><div class="sec-head"><h2>Ofertas</h2><a href="combos-tltfq/" data-link>Ver todos los combos</a></div>${grid(ofer)}</div></section>` : ""}
      ${promos}
      <section class="ig-sec"><div class="wrap ig-row"><div><h3>${svgIg} ${esc(C.instagram)}</h3><div>Estamos en Instagram</div></div><a href="https://instagram.com/${esc(C.instagram)}" target="_blank" rel="noopener">Seguinos</a></div></section>
      ${services()}`;
    if (main) { $("#mainProduct").innerHTML = productBlock(main, true); bindProduct($("#mainProduct"), main); }
    startSlider();
  }
  function services() {
    return `<section class="services"><div class="wrap services-row">
      <a href="${waLink("Hola! Quiero hacer una consulta")}" target="_blank" rel="noopener">${svgWa}<h3>¡Contactate con nosotros!</h3><p>Cliqueá acá y mandanos un mensaje a WhatsApp</p></a>
      <div>${svgCardIco}<h3>Todas las tarjetas hasta ${C.cuotasSinInteres} cuotas sin interés</h3></div>
      <div>${svgTruck}<h3>¡Envíos a todo el País!</h3></div></div></section>`;
  }
  let slTimer;
  function startSlider() {
    const el = $("#slider"); if (!el) return;
    const track = $(".slides", el), n = C.slider.length; let i = 0;
    track.querySelector(".slide")?.classList.add("on");
    const show = k => { i = (k + n) % n; track.style.transform = `translateX(-${i * 100}%)`; track.querySelectorAll(".slide").forEach((s, j) => s.classList.toggle("on", j === i)); document.querySelectorAll("#dots i").forEach((d, j) => d.classList.toggle("on", j === i)); };
    clearInterval(slTimer); slTimer = setInterval(() => { if (!document.hidden && document.body.contains(el)) show(i + 1); else if (!document.body.contains(el)) clearInterval(slTimer); }, 5000);
    el.addEventListener("click", e => { const b = e.target.closest("[data-sl]"); if (b) { e.preventDefault(); show(i + +b.dataset.sl); clearInterval(slTimer); } });
    let x0 = null;
    el.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); clearInterval(slTimer); } x0 = null; });
  }
  app.addEventListener("click", e => {
    const r = e.target.closest("[data-rail]");
    if (r) { const rail = $("#catRail"); rail.scrollBy({ left: rail.clientWidth * +r.dataset.rail * .9 }); }
  });

  // ---------- Listado / categoría ----------
  function listing({ titulo, cat, lista }) {
    const q = new URLSearchParams(location.search);
    const marca = q.get("marca") || "", orden = q.get("orden") || "";
    let L = lista.slice();
    if (marca) L = L.filter(p => p.marca === marca);
    if (orden === "menor") L.sort((a, b) => a.precio - b.precio);
    else if (orden === "mayor") L.sort((a, b) => b.precio - a.precio);
    else if (orden === "az") L.sort((a, b) => a.nombre.localeCompare(b.nombre));
    else if (orden === "za") L.sort((a, b) => b.nombre.localeCompare(a.nombre));
    else L.sort((a, b) => (sinStock(a) ? 1 : 0) - (sinStock(b) ? 1 : 0));
    const marcas = [...new Set(lista.map(p => p.marca).filter(Boolean))].sort();
    const head = cat && cat.header ? `<div class="cat-hero" style="background-image:url('${esc(cat.header)}')"><div class="wrap"><h1>${esc(titulo)}</h1></div></div><div class="wrap" style="padding-top:14px"><div class="crumbs"><a href="./" data-link>Inicio</a> / ${esc(titulo)}</div></div>`
      : `<div class="wrap cat-plain"><div class="crumbs"><a href="./" data-link>Inicio</a> / ${esc(titulo)}</div><h1>${esc(titulo)}</h1></div>`;
    const chips = !cat && !location.pathname.includes("search") ? `<div class="chips"><a class="chip on" href="productos/" data-link>Todos</a>${CATS.filter(c => PRODS.some(p => p.categorias.includes(c.handle))).map(c => `<a class="chip" href="${esc(c.handle)}/" data-link>${esc(c.nombre)}</a>`).join("")}</div>` : "";
    app.innerHTML = `${head}<div class="wrap" style="padding-bottom:60px">${chips}
      <div class="tools">
        ${marcas.length > 1 ? `<label>${svgFilter} Marca <select id="fMarca"><option value="">Todas</option>${marcas.map(m => `<option ${m === marca ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></label>` : ""}
        <label>${svgSort} Ordenar <select id="fOrden">${[["", "Destacados"], ["menor", "Precio: menor a mayor"], ["mayor", "Precio: mayor a menor"], ["az", "A - Z"], ["za", "Z - A"]].map(([v, t]) => `<option value="${v}" ${v === orden ? "selected" : ""}>${t}</option>`).join("")}</select></label>
        <span class="small">${L.length} producto${L.length === 1 ? "" : "s"}</span>
      </div>${grid(L, "g4")}</div>`;
    app.querySelectorAll("#fMarca, #fOrden").forEach(s => s.addEventListener("change", () => {
      const u = new URLSearchParams(location.search);
      const k = s.id === "fMarca" ? "marca" : "orden";
      if (s.value) u.set(k, s.value); else u.delete(k);
      history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : "")); render();
    }));
  }
  function search(s) {
    const t = norm(s).split(/\s+/).filter(Boolean);
    if (!t.length) return [];
    return PRODS.filter(p => { const h = norm(p.nombre + " " + p.marca + " " + p.categorias.map(c => catBy[c] ? catBy[c].nombre : c).join(" ")); return t.every(w => h.includes(w)); });
  }

  // ---------- Ficha de producto ----------
  const state = {};
  function productBlock(p, compact) {
    const st = state[p.id] || (state[p.id] = { img: 0, qty: 1, sabor: p.sabores && p.sabores.length ? (p.sabores.find(s => s.stock !== 0) || p.sabores[0]).nombre : null });
    const imgs = p.imagenes.length ? p.imagenes : [""];
    const sab = p.sabores && p.sabores.find(s => s.nombre === st.sabor);
    const avail = sab ? sab.stock : p.stock;
    const ok = !sinStock(p) && avail !== 0;
    const cat = p.categorias.map(c => catBy[c]).find(Boolean);
    const opts = p.sabores && p.sabores.length ? `<div class="opt-lbl">Sabor: <b>${esc(st.sabor)}</b></div><div class="opts">${p.sabores.map(s => `<button class="opt ${s.nombre === st.sabor ? "on" : ""} ${s.stock === 0 ? "nostock" : ""}" data-sabor="${esc(s.nombre)}">${esc(s.nombre)}</button>`).join("")}</div>` : "";
    const promo = p.promoCantidad ? `<div class="pd-promo"><b>${Math.round(p.promoCantidad.descuento * 100)}% OFF comprando ${p.promoCantidad.desde} o más.</b> Llevando ${p.promoCantidad.desde}: ${money(transf(lineTotal(p, p.promoCantidad.desde)))} por transferencia.</div>` : "";
    return `<div class="pd">
      <div class="gal">
        <div class="thumbs">${imgs.length > 1 ? imgs.map((s, i) => `<button class="${i === st.img ? "on" : ""}" data-img="${i}" aria-label="Foto ${i + 1}"><img src="${esc(s)}" alt="" loading="lazy"></button>`).join("") : ""}</div>
        <div class="gal-main">${sinStock(p) ? `<span class="nostock">SIN STOCK</span>` : ""}${imgs[st.img] ? `<img src="${esc(imgs[st.img])}" alt="${esc(p.nombre)}">` : ""}
          ${imgs.length > 1 ? `<button class="g-arr l" data-imgstep="-1" aria-label="Anterior">${svgL}</button><button class="g-arr r" data-imgstep="1" aria-label="Siguiente">${svgR}</button>` : ""}</div>
      </div>
      <div class="pd-info">
        ${compact ? "" : `<div class="crumbs"><a href="./" data-link>Inicio</a> / ${cat ? `<a href="${esc(cat.handle)}/" data-link>${esc(cat.nombre)}</a> / ` : ""}${esc(p.nombre)}</div>`}
        <h1>${esc(p.nombre)}</h1>
        <div class="pd-price">${priceHTML(p)}</div>
        ${promo}${opts}
        ${ok ? `<div class="buy"><div class="qty"><button data-q="-1" aria-label="Menos">−</button><span>${st.qty}</span><button data-q="1" aria-label="Más">+</button></div><button class="btn-gold" data-add>Agregar al carrito</button></div>
          ${typeof avail === "number" ? `<div class="stock-n">${avail} en stock</div>` : ""}`
          : `<button class="btn-gold" disabled>Sin stock</button><a class="btn-outline" style="margin-top:12px;text-decoration:none" target="_blank" rel="noopener" href="${waLink(`Hola! ¿Cuándo les entra ${p.nombre}${st.sabor ? " sabor " + st.sabor : ""}?`)}">Consultar por WhatsApp</a>`}
        ${compact ? `${p.descripcion ? `<div class="desc"><div class="desc-clip">${p.descripcion}</div></div>` : ""}<p><a href="productos/${esc(p.id)}/" data-link>Ver más</a></p>` : `
        <div class="acc">
          <details><summary>Medios de pago</summary><div class="acc-in">
            <p><b>Transferencia:</b> ${C.descuentoTransferencia * 100}% OFF. Te pasamos los datos al confirmar el pedido.</p>
            <p><b>Tarjetas de crédito:</b> hasta ${C.cuotasSinInteres} cuotas sin interés. Te mandamos un link de pago de Mercado Pago.</p>
            <p><b>Débito o dinero en Mercado Pago:</b> con link de pago.</p>
            <p><b>Efectivo:</b> ${C.descuentoEfectivo * 100}% OFF, solo en San Juan.</p></div></details>
          <details><summary>Medios de envío</summary><div class="acc-in">
            <p><b>Retiro en el local, sin cargo:</b> ${esc(C.local.direccion)}. ${esc(C.local.horario)}.</p>
            <p><b>Envío en San Juan:</b> te cotizamos el envío por WhatsApp según tu dirección.</p>
            <p><b>Envíos a todo el país:</b> te cotizamos el envío por WhatsApp según tu código postal.</p></div></details>
        </div>
        ${p.descripcion ? `<div class="desc"><h3 class="dtitle">Descripción</h3>${p.descripcion}</div>` : ""}
        <button class="share icon-btn" data-share style="font-size:14px">${svgShare} <u>Compartir</u></button>`}
      </div></div>`;
  }
  function bindProduct(root, p) {
    root.onclick = e => {
      const st = state[p.id];
      const t = e.target.closest("[data-img]"); if (t) { st.img = +t.dataset.img; return redraw(); }
      const s = e.target.closest("[data-imgstep]"); if (s) { const n = p.imagenes.length; st.img = (st.img + +s.dataset.imgstep + n) % n; return redraw(); }
      const sb = e.target.closest("[data-sabor]"); if (sb) { st.sabor = sb.dataset.sabor; st.qty = 1; return redraw(); }
      const q = e.target.closest("[data-q]"); if (q) { const sab = p.sabores && p.sabores.find(x => x.nombre === st.sabor); const max = Math.min(20, typeof (sab ? sab.stock : p.stock) === "number" ? (sab ? sab.stock : p.stock) : 20); st.qty = Math.max(1, Math.min(max, st.qty + +q.dataset.q)); return redraw(); }
      if (e.target.closest("[data-add]")) { addToCart(p.id, st.sabor, st.qty); openDrawer(); return; }
      if (e.target.closest("[data-share]")) {
        const url = location.origin + BASE + "productos/" + p.id + "/";
        if (navigator.share) navigator.share({ title: p.nombre, url }).catch(() => {}); else window.open("https://wa.me/?text=" + encodeURIComponent(p.nombre + " " + url), "_blank");
      }
    };
    function redraw() { const compact = !!root.closest(".pd-main-sec"); root.innerHTML = productBlock(p, compact); }
  }
  function product(p) {
    const rel = PRODS.filter(x => x.id !== p.id && !sinStock(x) && x.categorias.some(c => p.categorias.includes(c))).slice(0, 4);
    app.innerHTML = `<section class="sec" style="padding-top:30px"><div class="wrap" id="pdRoot"></div></section>
      ${rel.length ? `<section class="sec" style="padding-top:0"><div class="wrap"><div class="sec-head"><h2>Productos similares</h2></div>${grid(rel, "g4")}</div></section>` : ""}`;
    $("#pdRoot").innerHTML = productBlock(p, false); bindProduct($("#pdRoot"), p);
    track("ViewContent", { content_ids: [p.sku || p.id], content_name: p.nombre, content_type: "product", value: transf(p.precio), currency: "ARS" });
  }
  // "Comprar" en las tarjetas: con un solo sabor o sin sabores agrega directo; si no, abre la ficha
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-quick]"); if (!b) return;
    const p = byId[b.dataset.quick];
    const sab = p.sabores && p.sabores.filter(s => s.stock !== 0);
    if (sab && sab.length > 1) return go("productos/" + p.id + "/");
    addToCart(p.id, sab && sab.length ? sab[0].nombre : null, 1); openDrawer();
  });

  // ---------- Páginas ----------
  function contact() {
    const pretty = WA ? "+" + WA : "";
    app.innerHTML = `<div class="wrap page"><div class="crumbs"><a href="./" data-link>Inicio</a> / Contacto</div><h1>Contacto</h1>
      <div class="contact-grid">
        <a class="ccard" href="${waLink("Hola! Quiero hacer una consulta")}" target="_blank" rel="noopener"><b>WhatsApp</b><span>${esc(pretty)}</span><small>Consultas, pedidos y seguimiento</small></a>
        <a class="ccard" href="https://instagram.com/${esc(C.instagram)}" target="_blank" rel="noopener"><b>Instagram</b><span>@${esc(C.instagram)}</span><small>Novedades y promos</small></a>
        <a class="ccard" href="${esc(C.local.mapa)}" target="_blank" rel="noopener"><b>Local</b><span>${esc(C.local.direccion)}</span><small>${esc(C.local.horario)} · Ver en Google Maps</small></a>
        <a class="ccard" href="mailto:${esc(C.email)}"><b>Email</b><span>${esc(C.email)}</span><small>Te respondemos a la brevedad</small></a>
      </div>
      <h2>Cambios y devoluciones</h2>
      <p>Si el producto viene con una falla de fábrica, acercate al local o escribinos por WhatsApp: lo revisamos y te lo cambiamos.</p>
      <p>Tenés 10 días corridos desde que recibís la compra para arrepentirte, usando el <a href="${waLink("Hola! Quiero usar el botón de arrepentimiento para mi pedido N° ")}" target="_blank" rel="noopener">botón de arrepentimiento</a>.</p></div>`;
  }
  function howTo() {
    app.innerHTML = `<div class="wrap page"><div class="crumbs"><a href="./" data-link>Inicio</a> / ¿Cómo comprar?</div><h1>¿Cómo comprar?</h1>
      <p>Comprás en pocos pasos y terminás hablando con nosotros por WhatsApp. No hace falta crear cuenta.</p>
      <ol class="steps">
        <li><h3>Elegí tus productos</h3><p>Entrá al producto, elegí el sabor y la cantidad y tocá <b>Agregar al carrito</b>.</p></li>
        <li><h3>Revisá tu carrito</h3><p>Arriba a la derecha está el carrito. Ahí ves el total por transferencia (${C.descuentoTransferencia * 100}% OFF) y con tarjeta en hasta ${C.cuotasSinInteres} cuotas sin interés.</p></li>
        <li><h3>Completá tus datos</h3><p><b>En San Juan</b> retirás sin cargo en ${esc(C.local.direccion)} (${esc(C.local.horario.toLowerCase())}) o te lo mandamos con envío a cotizar. <b>En otra provincia</b> te cotizamos el envío por WhatsApp según tu código postal.</p></li>
        <li><h3>Elegí cómo pagar</h3><p><b>Transferencia:</b> ${C.descuentoTransferencia * 100}% OFF (alias ${esc(C.transferencia.alias)}). <b>Efectivo:</b> ${C.descuentoEfectivo * 100}% OFF, solo en San Juan. <b>Tarjeta o Mercado Pago:</b> te mandamos un link de pago, con hasta ${C.cuotasSinInteres} cuotas sin interés.</p></li>
        <li><h3>Enviá el pedido por WhatsApp</h3><p>Se abre el chat con todo el pedido escrito. Te confirmamos stock y envío, y coordinamos el pago.</p></li>
      </ol></div>`;
  }

  // ---------- Buscador ----------
  function closeSearch() { $("#searchRes").hidden = true; }
  $("#searchInput").addEventListener("input", e => {
    const r = search(e.target.value).slice(0, 6), box = $("#searchRes");
    if (!e.target.value.trim()) { box.hidden = true; return; }
    box.innerHTML = r.length ? r.map(p => `<a href="productos/${esc(p.id)}/" data-link><img src="${esc(p.imagenes[0] || "")}" alt=""><span>${esc(p.nombre)}<small>${money(transf(p.precio))} con Transferencia</small></span></a>`).join("") : `<div style="padding:12px" class="small">Sin resultados</div>`;
    box.hidden = false;
  });
  ["#searchForm", "#searchFormCel"].forEach(f => $(f).addEventListener("submit", e => { e.preventDefault(); const v = $("input", e.target).value.trim(); if (v) { closeSearch(); go("search/?q=" + encodeURIComponent(v)); } }));
  document.addEventListener("click", e => { if (!e.target.closest("#searchForm")) closeSearch(); });

  // ---------- Menú ----------
  const catsConProd = () => CATS.filter(c => PRODS.some(p => p.categorias.includes(c.handle)));
  function renderNav() {
    $("#navCats").innerHTML = `<div class="dd-in">${catsConProd().map(c => `<a href="${esc(c.handle)}/" data-link>${esc(c.nombre)}</a>`).join("")}</div>`;
    $("#mnavCats").innerHTML = catsConProd().map(c => `<a href="${esc(c.handle)}/" data-link>${esc(c.nombre)}</a>`).join("");
  }
  function closeMenu() { $("#mnav").hidden = true; document.body.style.overflow = ""; }
  $("#burger").addEventListener("click", () => { $("#mnav").hidden = false; document.body.style.overflow = "hidden"; });
  $("#mnav").addEventListener("click", e => { if (e.target.closest("[data-close-menu]")) closeMenu(); });

  // ---------- Anuncios ----------
  function adbar() {
    const A = C.anuncios || []; let i = 0;
    const draw = () => ["#adbarPc", "#adbarCel"].forEach(s => { $(s).innerHTML = `<button class="arr l" data-ad="-1" aria-label="Anterior">‹</button><span class="msg">${esc(A[i])}</span><button class="arr r" data-ad="1" aria-label="Siguiente">›</button>`; });
    if (!A.length) { $("#adbarPc").hidden = $("#adbarCel").hidden = true; return; }
    draw(); let t = setInterval(() => { i = (i + 1) % A.length; draw(); }, 4500);
    document.addEventListener("click", e => { const b = e.target.closest("[data-ad]"); if (b) { i = (i + +b.dataset.ad + A.length) % A.length; draw(); clearInterval(t); t = setInterval(() => { i = (i + 1) % A.length; draw(); }, 4500); } });
  }

  // ---------- Carrito ----------
  const KEY = "gcmCarrito", FKEY = "gcmDatos";
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  let cart = load(KEY, []).filter(l => byId[l.id]);
  let form = load(FKEY, {});
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); localStorage.setItem(FKEY, JSON.stringify(form)); } catch (e) { /* modo privado */ } updateBadge(); }
  function addToCart(id, sabor, qty) {
    const key = id + "|" + (sabor || "");
    const l = cart.find(x => x.key === key);
    if (l) l.qty = Math.min(20, l.qty + qty); else cart.push({ key, id, sabor, qty });
    save(); toast("Agregado al carrito"); document.dispatchEvent(new CustomEvent("gcm:add"));
    const p = byId[id]; track("AddToCart", { content_ids: [p.sku || p.id], content_name: p.nombre, content_type: "product", value: transf(lineTotal(p, qty)), currency: "ARS" });
  }
  function updateBadge() { const n = cart.reduce((a, l) => a + l.qty, 0); $("#cartCount").textContent = n; $("#cartBtn").classList.toggle("has", n > 0); }
  function totals(metodo) {
    const sub = cart.reduce((a, l) => a + lineTotal(byId[l.id], l.qty), 0);
    const lista = cart.reduce((a, l) => a + byId[l.id].precio * l.qty, 0);
    const payRate = metodo === "transferencia" ? C.descuentoTransferencia : metodo === "efectivo" ? C.descuentoEfectivo : 0;
    const dPago = sub * payRate;
    return { lista, dCant: lista - sub, sub, payRate, dPago, total: sub - dPago };
  }
  let view = "cart";
  function openDrawer(v = "cart") { view = v; $("#drawer").hidden = false; document.body.style.overflow = "hidden"; drawDrawer(); }
  function closeDrawer() { $("#drawer").hidden = true; document.body.style.overflow = ""; }
  function drawDrawer() {
    $("#backBtn").hidden = view !== "checkout";
    $("#drawerTitle").textContent = view === "cart" ? "Carrito de compras" : "Finalizar pedido";
    view === "cart" ? drawCart() : drawCheckout();
  }
  function lineHTML(l, editable) {
    const p = byId[l.id];
    return `<div class="line"><img src="${esc(p.imagenes[0] || "")}" alt="">
      <div><div class="n">${esc(p.nombre)}</div>${l.sabor ? `<div class="v">Sabor: ${esc(l.sabor)}</div>` : ""}
      ${editable ? `<div class="qty"><button data-lq="-1" data-k="${esc(l.key)}" aria-label="Menos">−</button><span>${l.qty}</span><button data-lq="1" data-k="${esc(l.key)}" aria-label="Más">+</button></div>
        <button class="rm" data-rm="${esc(l.key)}">Eliminar</button>` : `<div class="v">Cantidad: ${l.qty}</div>`}</div>
      <div class="p">${money(lineTotal(p, l.qty))}</div></div>`;
  }
  function promoHints() {
    return cart.map(l => { const p = byId[l.id]; if (!p.promoCantidad) return ""; const q = cart.filter(x => x.id === l.id).reduce((a, x) => a + x.qty, 0);
      return q < p.promoCantidad.desde ? `<div class="promo-note">Sumá ${p.promoCantidad.desde - q} más de <b>${esc(p.nombre)}</b> y te llevás <b>${Math.round(p.promoCantidad.descuento * 100)}% OFF</b>.</div>` : ""; }).filter((v, i, a) => v && a.indexOf(v) === i).join("");
  }
  function drawCart() {
    if (!cart.length) {
      $("#drawerBody").innerHTML = `<div class="empty">El carrito de compras está vacío.<br><br><a class="btn-outline" style="display:inline-block;width:auto;text-decoration:none" href="productos/" data-link data-close-drawer>Ver productos</a></div>`;
      $("#drawerFoot").innerHTML = ""; return;
    }
    const t = totals("transferencia"), tc = totals("credito");
    $("#drawerBody").innerHTML = cart.map(l => lineHTML(l, true)).join("") + promoHints();
    $("#drawerFoot").innerHTML = `
      ${t.dCant > 0.5 ? `<div class="tot disc"><span>Promo por cantidad</span><span>−${money(t.dCant)}</span></div>` : ""}
      <div class="tot"><span>Subtotal con tarjeta</span><span>${money(tc.total)}</span></div>
      <div class="tbox"><div class="lbl">Total con Transferencia (${C.descuentoTransferencia * 100}% OFF)</div><div class="big">${money(t.total)}</div>
      <div class="small">O ${C.cuotasSinInteres} cuotas sin interés de ${money(tc.total / C.cuotasSinInteres)}</div></div>
      <div class="small" style="margin-bottom:10px">Envío: retiro sin cargo en el local, o te lo cotizamos por WhatsApp.</div>
      <button class="btn-gold" id="toCheckout">Iniciar compra</button>`;
  }

  // ---------- Checkout ----------
  const METODOS = [
    { id: "transferencia", n: "Transferencia bancaria", s: () => `${C.descuentoTransferencia * 100}% OFF` },
    { id: "efectivo", n: "Efectivo", s: () => `${C.descuentoEfectivo * 100}% OFF · solo en San Juan` },
    { id: "credito", n: "Tarjeta de crédito", s: () => `Hasta ${C.cuotasSinInteres} cuotas sin interés con link de pago` },
    { id: "debito", n: "Tarjeta de débito", s: () => "Te enviamos un link de pago de Mercado Pago" },
    { id: "mercadopago", n: "Dinero en cuenta de Mercado Pago", s: () => "Te enviamos un link de pago" },
  ];
  const PROVINCIAS = ["Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán"];
  const DEPTOS_SJ = ["Capital", "Rivadavia", "Santa Lucía", "Chimbas", "Rawson", "Pocito", "9 de Julio", "25 de Mayo", "Albardón", "Angaco", "Calingasta", "Caucete", "Iglesia", "Jáchal", "San Martín", "Sarmiento", "Ullum", "Valle Fértil", "Zonda"];
  const fv = k => form[k] ?? "";
  const inp = (k, label, attrs = "") => `<div class="field" data-f="${k}"><label for="f_${k}">${label}</label><input id="f_${k}" name="${k}" value="${esc(fv(k))}" ${attrs}></div>`;
  const sel = (k, label, opts) => `<div class="field" data-f="${k}"><label for="f_${k}">${label}</label><select id="f_${k}" name="${k}"><option value="">Elegí…</option>${opts.map(d => `<option ${fv(k) === d ? "selected" : ""}>${d}</option>`).join("")}</select></div>`;
  const choice = (name, val, title, sub, amt, off, gold) => `<label class="choice ${fv(name) === val ? "on" : ""} ${off ? "off" : ""}">
      <input type="radio" name="${name}" value="${val}" ${fv(name) === val ? "checked" : ""} ${off ? "disabled" : ""}>
      <span><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span>${amt ? `<span class="amt ${gold ? "gold" : ""}">${amt}</span>` : ""}</label>`;
  function drawCheckout() {
    const sj = fv("zona") === "sanjuan", otra = fv("zona") === "otra";
    if (!sj && form.pago === "efectivo") form.pago = "";
    let entrega = "";
    if (sj) {
      entrega = `<div class="choices">${choice("entregaSJ", "retiro", "Retiro en el local", `Sin cargo · ${esc(C.local.direccion)} · ${esc(C.local.horario)}`)}${choice("entregaSJ", "envio", "Envío a domicilio en San Juan", "Te cotizamos el envío por WhatsApp")}</div>`;
      if (fv("entregaSJ") === "envio") entrega += `<div style="margin-top:10px">${inp("calle", "Calle y número", 'autocomplete="street-address"')}${sel("depto", "Departamento", DEPTOS_SJ)}${inp("barrio", "Barrio / referencias (opcional)")}</div>`;
    } else if (otra) {
      entrega = `<div class="choices">${choice("envioTipo", "domicilio", "Envío a domicilio", "Te cotizamos el envío por WhatsApp")}${choice("envioTipo", "sucursal", "Retiro en sucursal del correo", "Te cotizamos el envío por WhatsApp")}</div>
        <div style="margin-top:10px">${inp("dni", "DNI (lo pide el correo)", 'inputmode="numeric" maxlength="10"')}${sel("provincia", "Provincia", PROVINCIAS)}
        <div class="row2">${inp("localidad", "Localidad / ciudad", 'autocomplete="address-level2"')}${inp("cp", "Código postal", 'maxlength="8" autocomplete="postal-code"')}</div>
        <div class="row3">${inp("calle", "Calle", 'autocomplete="address-line1"')}${inp("numero", "Número", 'inputmode="numeric"')}${inp("piso", "Piso/Depto")}</div>
        ${inp("referencia", "Entre calles / referencias (opcional)")}</div>`;
    }
    const pagos = METODOS.map(m => { const t = totals(m.id), off = m.id === "efectivo" && !sj;
      const sub = m.id === "credito" ? `${C.cuotasSinInteres} cuotas sin interés de ${money(t.total / C.cuotasSinInteres)}` : m.s();
      return choice("pago", m.id, m.n, off ? "Solo disponible en San Juan" : sub, money(t.total), off, t.payRate > 0); }).join("");
    $("#drawerBody").innerHTML = `<form id="ck" novalidate>
      <div class="step">Tu pedido</div>${cart.map(l => lineHTML(l, false)).join("")}
      <div class="step">1 · Tus datos</div>
      ${inp("nombre", "Nombre y apellido", 'autocomplete="name"')}
      ${inp("tel", "Teléfono / WhatsApp", 'inputmode="tel" autocomplete="tel" placeholder="Ej: 264 512 3456"')}
      <div class="step">2 · ¿Dónde estás?</div>
      <div class="seg">${choice("zona", "sanjuan", "San Juan")}${choice("zona", "otra", "Otra provincia")}</div>
      <div style="margin-top:10px">${entrega}</div>
      <div class="step">3 · ¿Cómo querés pagar?</div>
      <div class="choices">${pagos}</div>
      <div class="step">4 · Comentarios (opcional)</div>
      <div class="field" data-f="nota"><textarea id="f_nota" name="nota" rows="3" placeholder="Horario para recibir, consultas…">${esc(fv("nota"))}</textarea></div>
      <p class="errmsg" id="err" hidden></p></form>`;
    drawCheckoutFoot();
  }
  function envioTxt() {
    if (form.zona === "sanjuan") return form.entregaSJ === "retiro" ? "Sin cargo (retiro)" : form.entregaSJ === "envio" ? "A cotizar" : "—";
    return form.zona === "otra" ? "A cotizar" : "—";
  }
  function drawCheckoutFoot() {
    const m = form.pago || "transferencia", t = totals(m), mo = METODOS.find(x => x.id === m);
    $("#drawerFoot").innerHTML = `
      <div class="tot"><span>Subtotal</span><span>${money(t.lista)}</span></div>
      ${t.dCant > 0.5 ? `<div class="tot disc"><span>Promo por cantidad</span><span>−${money(t.dCant)}</span></div>` : ""}
      ${t.payRate ? `<div class="tot disc"><span>Descuento ${mo.n.toLowerCase()} (${t.payRate * 100}%)</span><span>−${money(t.dPago)}</span></div>` : ""}
      <div class="tot"><span>Envío</span><span>${envioTxt()}</span></div>
      <div class="tot main"><span>Total${form.pago ? "" : " por transferencia"}</span><span>${money(t.total)}</span></div>
      <button class="btn-wa" id="sendWa" style="margin-top:10px">${svgWaSm} Enviar pedido por WhatsApp</button>
      <div class="small" style="text-align:center;margin-top:6px">Te respondemos para confirmar stock, pago y envío.</div>`;
  }
  function validate() {
    const req = ["nombre", "tel", "zona", "pago"];
    if (form.zona === "sanjuan") { req.push("entregaSJ"); if (form.entregaSJ === "envio") req.push("calle", "depto"); }
    if (form.zona === "otra") req.push("envioTipo", "dni", "provincia", "localidad", "cp", "calle", "numero");
    const bad = req.filter(k => !String(form[k] || "").trim());
    if (form.tel && String(form.tel).replace(/\D/g, "").length < 8) bad.push("tel");
    if (form.zona === "otra" && form.dni && !/^\d{7,8}$/.test(form.dni.replace(/\D/g, ""))) bad.push("dni");
    if (form.pago === "efectivo" && form.zona !== "sanjuan") bad.push("pago");
    document.querySelectorAll(".field.err").forEach(f => f.classList.remove("err"));
    bad.forEach(k => document.querySelector(`.field[data-f="${k}"]`)?.classList.add("err"));
    const names = { nombre: "nombre", tel: "teléfono", zona: "dónde estás", pago: "forma de pago", entregaSJ: "retiro o envío", calle: "calle", depto: "departamento", envioTipo: "domicilio o sucursal", dni: "DNI", provincia: "provincia", localidad: "localidad", cp: "código postal", numero: "número" };
    const err = $("#err");
    if (bad.length) { err.hidden = false; err.textContent = "Revisá: " + [...new Set(bad)].map(k => names[k]).join(", ") + "."; err.scrollIntoView({ behavior: "smooth", block: "center" }); return false; }
    err.hidden = true; return true;
  }
  function orderId() { const d = new Date(), p = n => String(n).padStart(2, "0"); return `GCM-${p(d.getDate())}${p(d.getMonth() + 1)}-${p(d.getHours())}${p(d.getMinutes())}${Math.floor(Math.random() * 90 + 10)}`; }
  function buildMessage(id) {
    const t = totals(form.pago), mo = METODOS.find(x => x.id === form.pago), L = [];
    L.push(`*Nuevo pedido · GCM Suplementos*`, `Pedido N° ${id}`, "", "*Productos*");
    cart.forEach(l => { const p = byId[l.id]; L.push(`• ${l.qty} x ${p.nombre}${l.sabor ? ` (${l.sabor})` : ""} — ${money(lineTotal(p, l.qty))}`); });
    L.push("", `Subtotal: ${money(t.lista)}`);
    if (t.dCant > 0.5) L.push(`Promo por cantidad: −${money(t.dCant)}`);
    if (t.payRate) L.push(`Descuento ${mo.n.toLowerCase()} (${t.payRate * 100}%): −${money(t.dPago)}`);
    L.push(`Envío: ${envioTxt().toLowerCase()}`, `*Total: ${money(t.total)}*`, "");
    let pago = mo.n; if (form.pago === "credito") pago += ` (hasta ${C.cuotasSinInteres} cuotas sin interés de ${money(t.total / C.cuotasSinInteres)})`;
    L.push(`*Forma de pago:* ${pago}`);
    if (form.zona === "sanjuan") {
      if (form.entregaSJ === "retiro") L.push(`*Entrega:* Retiro en el local`);
      else L.push(`*Entrega:* Envío en San Juan (a cotizar)`, `Dirección: ${form.calle}, ${form.depto}${form.barrio ? ` (${form.barrio})` : ""}`);
    } else {
      L.push(`*Entrega:* ${form.envioTipo === "sucursal" ? "Retiro en sucursal del correo" : "Envío a domicilio"} (a cotizar)`, `Dirección: ${form.calle} ${form.numero}${form.piso ? `, ${form.piso}` : ""}`, `${form.localidad}, ${form.provincia} · CP ${String(form.cp).toUpperCase()}`);
      if (form.referencia) L.push(`Referencias: ${form.referencia}`);
    }
    L.push("", "*Mis datos*", `Nombre: ${form.nombre}`, `Teléfono: ${form.tel}`);
    if (form.zona === "otra") L.push(`DNI: ${form.dni}`);
    if (form.nota) L.push("", `Comentarios: ${form.nota}`);
    return L.join("\n");
  }
  function send() {
    if (!validate()) return;
    const id = orderId(), msg = buildMessage(id), t = totals(form.pago);
    if (C.urlApp) {
      const items = cart.map(l => { const p = byId[l.id]; return { sku: p.sku || "", sabor: l.sabor || "", nombre: p.nombre + (l.sabor ? " · " + l.sabor : ""), cantidad: l.qty, precio: p.precio, subtotal: lineTotal(p, l.qty) }; });
      try { fetch(C.urlApp, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ accion: "pedidoWeb", id, fecha: new Date().toISOString(), cliente: form, items, pago: form.pago, totales: { subtotal: t.lista, descCantidad: Math.round(t.dCant), descPago: Math.round(t.dPago), total: Math.round(t.total) }, mensaje: msg }) }); } catch (e) { /* no bloquea el pedido */ }
    }
    track("Lead", { value: Math.round(t.total), currency: "ARS", content_ids: cart.map(l => byId[l.id].sku || l.id) });
    window.open(waLink(msg), "_blank");
    $("#drawerBody").innerHTML = `<div class="empty"><h3 style="color:var(--gold);margin-bottom:10px">¡Listo! Pedido ${id}</h3>
      <p>Se abrió WhatsApp con tu pedido. Si no se abrió, tocá el botón de abajo.</p>
      <a class="btn-wa" href="${waLink(msg)}" target="_blank" rel="noopener">${svgWaSm} Abrir WhatsApp</a>
      ${form.pago === "transferencia" && C.transferencia ? `<div class="tbox" style="text-align:left;margin-top:20px"><div class="lbl">Datos para transferir ${money(t.total)}</div>
        <div class="small" style="color:#fff;line-height:1.8">Alias: <b>${esc(C.transferencia.alias)}</b><br>CVU: ${esc(C.transferencia.cvu)}<br>Titular: ${esc(C.transferencia.titular)}<br>Banco: ${esc(C.transferencia.banco)}</div>
        <div class="small" style="margin-top:6px">Esperá que te confirmemos el stock por WhatsApp y mandanos el comprobante con tu número de pedido.</div></div>` : ""}</div>`;
    $("#drawerFoot").innerHTML = `<button class="btn-outline" data-close-drawer>Seguir comprando</button>`;
    cart = []; save();
  }
  $("#drawer").addEventListener("click", e => {
    if (e.target.closest("[data-close-drawer]")) return closeDrawer();
    if (e.target.closest("#backBtn")) { view = "cart"; return drawDrawer(); }
    if (e.target.closest("#toCheckout")) { view = "checkout"; drawDrawer(); $("#drawerBody").scrollTop = 0; const t = totals("transferencia"); track("InitiateCheckout", { value: Math.round(t.total), currency: "ARS", num_items: cart.reduce((a, l) => a + l.qty, 0) }); return; }
    if (e.target.closest("#sendWa")) return send();
    const q = e.target.closest("[data-lq]");
    if (q) { const l = cart.find(x => x.key === q.dataset.k); l.qty = Math.max(1, Math.min(20, l.qty + +q.dataset.lq)); save(); return drawCart(); }
    const r = e.target.closest("[data-rm]");
    if (r) { cart = cart.filter(x => x.key !== r.dataset.rm); save(); return drawCart(); }
  });
  $("#drawer").addEventListener("input", e => { const el = e.target; if (!el.name) return; form[el.name] = el.value; save(); el.closest(".field")?.classList.remove("err"); });
  $("#drawer").addEventListener("change", e => {
    const el = e.target; if (!el.name) return; form[el.name] = el.value; save();
    if (el.type === "radio" || el.tagName === "SELECT") { const y = $("#drawerBody").scrollTop; drawCheckout(); $("#drawerBody").scrollTop = y; }
  });
  $("#cartBtn").addEventListener("click", () => openDrawer());
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeDrawer(); closeMenu(); } });

  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 2200); }

  // ---------- Meta Pixel ----------
  function pixel() {
    if (!C.metaPixel) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq("init", C.metaPixel);
  }
  function track(ev, data) { try { if (window.fbq) window.fbq("track", ev, data || {}); } catch (e) { /* sin pixel */ } }

  // ---------- Pie y extras ----------
  function footer() {
    $("#footIg").href = "https://instagram.com/" + C.instagram;
    $("#footContact").innerHTML = `<a href="${waLink()}" target="_blank" rel="noopener">+${esc(WA)}</a><a href="mailto:${esc(C.email)}">${esc(C.email)}</a><a href="${esc(C.local.mapa)}" target="_blank" rel="noopener">${esc(C.local.direccion)}</a><a>${esc(C.local.horario)}</a>`;
    $("#footCuit").textContent = C.cuit; $("#year").textContent = new Date().getFullYear();
    $("#arrepentimiento").href = waLink("Hola! Quiero usar el botón de arrepentimiento para mi pedido N° ");
    $("#waFloat").href = waLink("Hola! Quiero hacer una consulta");
    try { if (!localStorage.getItem("gcmCookies")) $("#cookies").hidden = false; } catch (e) { /* */ }
    $("#cookiesOk").addEventListener("click", () => { $("#cookies").hidden = true; try { localStorage.setItem("gcmCookies", "1"); } catch (e) { /* */ } });
  }

  // ---------- Stock y precios desde la app de gestión (opcional) ----------
  function syncApp() {
    if (!C.urlApp || !window.fetch) return;
    fetch(C.urlApp + (C.urlApp.includes("?") ? "&" : "?") + "api=web").then(r => r.json()).then(d => {
      const S = (d && d.productos) || {};
      window.PRODUCTOS.forEach(p => {
        const x = S[p.sku]; if (!x) return;
        if (x.precio > 0) p.precio = x.precio;
        if ("antes" in x) p.antes = x.antes > 0 ? x.antes : null;
        if (typeof x.stock === "number") p.stock = x.stock;
        if (x.sabores && p.sabores) p.sabores.forEach(s => { if (typeof x.sabores[s.nombre] === "number") s.stock = x.sabores[s.nombre]; });
        if (x.visible === false) p.visible = false;
      });
      PRODS = window.PRODUCTOS.filter(p => p.visible !== false); byId = Object.fromEntries(PRODS.map(p => [p.id, p]));
      cart = cart.filter(l => byId[l.id]); updateBadge(); renderNav(); render();
    }).catch(() => {});
  }

  // ---------- Íconos ----------
  const svgL = `<svg width="14" height="14" viewBox="0 0 256 512" fill="currentColor"><path d="M241 451.8l-18.1 18.1L9.1 256 222.9 42.2 241 60.3 45.3 256z"/></svg>`;
  const svgR = `<svg width="14" height="14" viewBox="0 0 256 512" fill="currentColor"><path d="M210.7 256L15 60.3l18.1-18.1L246.9 256 33.1 469.9 15 451.8z"/></svg>`;
  const svgIg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>`;
  const svgWaSm = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2s.2-1.1.2-1.2-.2-.2-.4-.3z"/></svg>`;
  const svgWa = svgWaSm.replace('width="20" height="20"', 'width="30" height="30"');
  const svgCardIco = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/></svg>`;
  const svgTruck = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 6h12v10H2zM14 9h4l3 3v4h-7z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>`;
  const svgShare = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>`;
  const svgFilter = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 4h18l-7 8v6l-4 2v-8z"/></svg>`;
  const svgSort = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 4v16M3 16l4 4 4-4M14 6h7M14 11h5M14 16h3"/></svg>`;

  // ---------- Inicio ----------
  // Direcciones que llegaron por 404.html (ej. /productos/creatina.../)
  const r = new URLSearchParams(location.search).get("r");
  if (r != null) history.replaceState(null, "", BASE + r.replace(/^\/+/, "") + location.hash);
  pixel(); adbar(); renderNav(); footer(); updateBadge(); render(); syncApp();
})();
