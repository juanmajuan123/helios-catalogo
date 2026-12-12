// HELIOS — catálogo estático (GitHub Pages) + bolsa + pedido por WhatsApp
(() => {
  const WHATSAPP = "524611265166";
  const P = (window.PRODUCTOS || []);
  const CATS = ["Todo", "Camisas", "Pantalones", "Calzado", "Gorras", "Ocio"];
  const GENS = ["Todos", "Hombre", "Mujer", "Unisex"];
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + (Number.isInteger(n) ? n.toLocaleString("es-MX") : n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const off = (p) => p.antes > p.precio ? Math.round((1 - p.precio / p.antes) * 100) : 0;
  const img = (f) => "fotos/" + encodeURIComponent(f);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  let state = { cat: "Todo", gen: "Todos", q: "", sort: "" };
  let bag = load();

  function load() { try { return JSON.parse(localStorage.getItem("helios_bag")) || {}; } catch { return {}; } }
  function save() { try { localStorage.setItem("helios_bag", JSON.stringify(bag)); } catch {} }
  const byId = (id) => P.find((p) => p.id === +id);

  // ---------- filtros ----------
  function renderCats() {
    $("cats").innerHTML = CATS.filter((c) => c === "Todo" || P.some((p) => p.categoria === c)).map((c) => {
      const n = c === "Todo" ? P.length : P.filter((p) => p.categoria === c).length;
      return `<button class="cat" data-cat="${c}" aria-pressed="${c === state.cat}">${c}<sup>${n}</sup></button>`;
    }).join("");
    $("genders").innerHTML = GENS.map((g) => `<button class="gen" data-gen="${g}" aria-pressed="${g === state.gen}">${g}</button>`).join("");
  }

  function list() {
    const q = norm(state.q);
    let l = P.filter((p) =>
      (state.cat === "Todo" || p.categoria === state.cat) &&
      (state.gen === "Todos" || p.genero === state.gen || (state.gen !== "Unisex" && p.genero === "Unisex")) &&
      (!q || norm(`${p.nombre} ${p.descripcion} ${p.categoria}`).includes(q)));
    if (state.sort === "asc") l = [...l].sort((a, b) => a.precio - b.precio);
    if (state.sort === "dsc") l = [...l].sort((a, b) => b.precio - a.precio);
    if (state.sort === "desc") l = [...l].sort((a, b) => off(b) - off(a));
    const rank = (p) => (p.stock <= 0 ? 2 : 0) + (p.fotos.length ? 0 : 1);   // con foto primero, vendidos al final
    return l.map((p, i) => [p, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]);
  }

  function renderGrid() {
    const l = list();
    $("count").textContent = `${l.length} ${l.length === 1 ? "pieza" : "piezas"}`;
    if (!l.length) { $("grid").innerHTML = `<p class="empty">No hay piezas con esos filtros. Prueba con otra categoría o búsqueda.</p>`; return; }
    $("grid").innerHTML = l.map((p) => {
      const o = off(p);
      const ph = p.fotos.length
        ? `<img src="${img(p.fotos[0])}" alt="${esc(p.nombre)}" loading="lazy">${p.fotos[1] ? `<img class="alt" src="${img(p.fotos[1])}" alt="" loading="lazy">` : ""}`
        : `<div class="noimg">${esc(p.nombre)}</div>`;
      return `<button class="card ${p.stock <= 0 ? "out" : ""}" data-id="${p.id}">
        <div class="ph">${ph}
          ${o && p.stock > 0 ? `<span class="tag">-${o}%</span>` : ""}
          ${p.stock <= 0 ? `<span class="tag new">Vendido</span>` : p.condicion === "Nuevo" ? `<span class="tag new">Nuevo</span>` : ""}
        </div>
        <h3 class="c-name">${esc(p.nombre)}</h3>
        <p class="c-desc">${esc(p.descripcion)}</p>
        <div class="c-price"><span class="now">${money(p.precio)}</span>${p.antes ? `<span class="was">${money(p.antes)}</span>` : ""}</div>
      </button>`;
    }).join("");
  }

  // ---------- ficha ----------
  let current = null;
  function openSheet(id) {
    const p = byId(id); if (!p) return; current = p;
    $("pName").textContent = p.nombre;
    $("pMeta").textContent = [p.categoria, p.genero, p.condicion].filter(Boolean).join(" / ");
    $("pDesc").textContent = p.descripcion;
    $("pPrice").innerHTML = `<span class="now">${money(p.precio)}</span>${p.antes ? `<span class="was">${money(p.antes)}</span><span class="off">-${off(p)}%</span>` : ""}`;
    $("pStock").textContent = p.stock > 0 ? (p.stock === 1 ? "Última pieza disponible" : `${p.stock} piezas disponibles`) : "Vendido";
    setPhoto(0);
    $("pThumbs").innerHTML = p.fotos.length > 1 ? p.fotos.map((f, i) => `<button data-i="${i}" aria-current="${i === 0}" aria-label="Foto ${i + 1}"><img src="${img(f)}" alt=""></button>`).join("") : "";
    const inBag = (bag[p.id] || 0) >= p.stock;
    $("pAdd").disabled = p.stock <= 0 || inBag;
    $("pAdd").textContent = p.stock <= 0 ? "Vendido" : inBag ? "Ya está en tu bolsa" : "Agregar a la bolsa";
    $("scrim").hidden = false; $("sheet").show(); document.body.style.overflow = "hidden";
  }
  function setPhoto(i) {
    const p = current;
    $("pPhoto").src = p.fotos[i] ? img(p.fotos[i]) : "logo.png";
    $("pPhoto").alt = p.nombre;
    $("pThumbs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", +b.dataset.i === i));
  }
  function closeAll() {
    $("sheet").close(); $("bag").classList.remove("open"); $("bag").setAttribute("aria-hidden", "true");
    $("scrim").hidden = true; document.body.style.overflow = "";
  }

  // ---------- bolsa ----------
  function add(p) {
    bag[p.id] = Math.min((bag[p.id] || 0) + 1, p.stock); save(); renderBag();
    toast(`${p.nombre} se agregó a tu bolsa`);
  }
  function renderBag() {
    for (const id of Object.keys(bag)) { const p = byId(id); if (!p || p.stock <= 0) delete bag[id]; }
    const items = Object.entries(bag).map(([id, q]) => ({ p: byId(id), q }));
    const count = items.reduce((n, x) => n + x.q, 0);
    const total = items.reduce((n, x) => n + x.q * x.p.precio, 0);
    const saving = items.reduce((n, x) => n + x.q * (x.p.antes ? x.p.antes - x.p.precio : 0), 0);
    $("bagCount").textContent = count;
    $("bagTotal").textContent = money(Math.round(total * 100) / 100);
    $("bagSaving").hidden = saving <= 0;
    $("bagSaving").textContent = `Ahorras ${money(Math.round(saving * 100) / 100)}`;
    $("send").disabled = !count;
    $("bagItems").innerHTML = items.length ? items.map(({ p, q }) => `
      <li>
        ${p.fotos[0] ? `<img src="${img(p.fotos[0])}" alt="">` : `<span class="ni"></span>`}
        <span class="n">${esc(p.nombre)}${q > 1 ? ` ×${q}` : ""}</span>
        <span class="p">${money(Math.round(p.precio * q * 100) / 100)}</span>
        <span class="d">${esc(p.descripcion)}</span>
        <button class="rm" data-rm="${p.id}">Quitar</button>
      </li>`).join("") : `<li class="bag-empty">Tu bolsa está vacía.</li>`;
    return { items, total };
  }
  function send() {
    const { items, total } = renderBag(); if (!items.length) return;
    const name = $("buyer").value.trim();
    if (!name) { $("buyer").focus(); toast("Escribe tu nombre para enviar el pedido"); return; }
    const lines = items.map(({ p, q }) => `• #${p.id} ${p.nombre}${q > 1 ? ` x${q}` : ""} — ${money(p.precio * q)}`);
    const msg = `¡Hola! Soy ${name}. Quiero este pedido de HELIOS:\n\n${lines.join("\n")}\n\nTotal: ${money(Math.round(total * 100) / 100)}\nPago: transferencia`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  }
  function toast(t) {
    const el = $("toast"); el.textContent = t; el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2600);
  }

  // ---------- eventos ----------
  $("cats").addEventListener("click", (e) => { const b = e.target.closest(".cat"); if (!b) return; state.cat = b.dataset.cat; renderCats(); renderGrid(); });
  $("genders").addEventListener("click", (e) => { const b = e.target.closest(".gen"); if (!b) return; state.gen = b.dataset.gen; renderCats(); renderGrid(); });
  $("q").addEventListener("input", (e) => { state.q = e.target.value; renderGrid(); });
  $("sort").addEventListener("change", (e) => { state.sort = e.target.value; renderGrid(); });
  $("grid").addEventListener("click", (e) => { const c = e.target.closest(".card"); if (c) openSheet(c.dataset.id); });
  $("pThumbs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setPhoto(+b.dataset.i); });
  $("pAdd").addEventListener("click", () => { add(current); closeAll(); });
  document.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeAll));
  $("scrim").addEventListener("click", closeAll);
  $("sheet").addEventListener("cancel", (e) => { e.preventDefault(); closeAll(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
  $("bagBtn").addEventListener("click", () => { $("bag").classList.add("open"); $("bag").setAttribute("aria-hidden", "false"); $("scrim").hidden = false; });
  $("bagClose").addEventListener("click", closeAll);
  $("bagItems").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) { delete bag[b.dataset.rm]; save(); renderBag(); } });
  $("send").addEventListener("click", send);

  renderCats(); renderGrid(); renderBag();
})();
