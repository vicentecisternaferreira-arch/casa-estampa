// Catálogo de carcasas — Casa Estampa
// 1) Pega aquí el enlace CSV de tu Google Sheets publicado. Si lo dejas vacío, se usa productos.csv
const SHEET_CSV_URL = "";
const CAT_WA = (typeof WHATSAPP !== "undefined") ? WHATSAPP : "56900000000";
const ESTADOS = { disponible: "Disponible", pocas: "Pocas unidades", agotado: "Agotado", consultar: "Consultar disponibilidad" };
const POR_PAGINA = 12;

const CSS = `
.cat-tools{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:22px}
.cat-tools input{flex:1;min-width:220px;max-width:380px}
.cat-chips{display:flex;flex-wrap:wrap;gap:8px}
.cat-chip{padding:8px 16px;border:1px solid var(--terra,#b4623a);border-radius:30px;background:transparent;color:var(--ink,#3a2a22);font:700 12px "DM Sans",sans-serif;cursor:pointer}
.cat-chip.on{background:var(--terra,#b4623a);color:#fff}
.cat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:18px}
.cat-card{background:#fff;border:1px solid var(--line,#efdfd3);border-radius:8px;overflow:hidden;display:flex;flex-direction:column}
.cat-card img,.cat-ph{width:100%;aspect-ratio:1;object-fit:cover;display:grid;place-items:center;background:var(--peach,#f9e6d8);color:var(--terra,#b4623a);font-size:34px}
.cat-body{padding:16px;display:flex;flex-direction:column;gap:6px;flex:1}
.cat-body small{color:var(--green,#283d32);font-size:12px}
.cat-body h3{font-size:16px;margin:0}
.cat-price{font:700 20px "Playfair Display",serif;color:var(--terra,#b4623a)}
.cat-badge{align-self:flex-start;padding:4px 10px;border-radius:30px;font-size:11px;font-weight:700}
.cat-disponible{background:#e3f4e8;color:#17663a}.cat-pocas{background:#fff1d6;color:#8a5a00}.cat-agotado{background:#f6e0e0;color:#9b2c2c}.cat-consultar{background:#ececec;color:#555}.cat-fecha{text-align:center;font-size:12px;color:#7a6457;margin-top:18px}
.cat-body .button{margin-top:auto;padding:11px 14px;font-size:12px}
.cat-msg{text-align:center;color:var(--green,#283d32);padding:20px}
.cat-more{display:block;margin:26px auto 0}`;

const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; rows.push(row); row = []; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift().map((h) => h.trim().toLowerCase());
  return rows.filter((r) => r.some((x) => x.trim()))
    .map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
}

async function iniciarCatalogo() {
  const root = document.getElementById("catalogo-app");
  if (!root) return;
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  root.append(el("p", "cat-msg", "Cargando catálogo..."));
  let items;
  try {
    const r = await fetch(SHEET_CSV_URL || "productos.csv");
    if (!r.ok) throw new Error();
    items = parseCSV(await r.text());
  } catch {
    root.replaceChildren(el("p", "cat-msg", "No pudimos cargar el catálogo. Escríbenos por WhatsApp y te ayudamos."));
    return;
  }

  // Stock automático (lo actualiza GitHub). Si falla, los modelos quedan en "Consultar".
  let stock = {}, fecha = "";
  try {
    const s = await (await fetch("stock.json", { cache: "no-cache" })).json();
    stock = s.stock || {}; fecha = s.actualizado || "";
  } catch {}

  let q = "", marca = "Todas", visibles = POR_PAGINA;
  const marcas = ["Todas", ...new Set(items.map((p) => p.marca).filter(Boolean))];

  const buscar = el("input"); buscar.type = "search"; buscar.placeholder = "Busca tu modelo (ej. iPhone 13, A51...)"; buscar.setAttribute("aria-label", "Buscar modelo");
  const chips = el("div", "cat-chips");
  const tools = el("div", "cat-tools"); tools.append(buscar, chips);
  const grid = el("div", "cat-grid");
  const more = el("button", "button button-outline cat-more", "Ver más modelos");
  const nota = el("p", "cat-fecha", fecha ? "Disponibilidad actualizada el " + new Date(fecha).toLocaleString("es-CL", { dateStyle: "short", timeStyle: "short" }) : "");
  root.replaceChildren(tools, grid, more, nota);

  function dibujar() {
    chips.replaceChildren(...marcas.map((m) => {
      const b = el("button", "cat-chip" + (m === marca ? " on" : ""), m); b.type = "button";
      b.onclick = () => { marca = m; visibles = POR_PAGINA; dibujar(); };
      return b;
    }));
    const lista = items.filter((p) => (marca === "Todas" || p.marca === marca) && (p.marca + " " + p.modelo).toLowerCase().includes(q));
    grid.replaceChildren(...(lista.length ? lista.slice(0, visibles).map(tarjeta) :
      [el("p", "cat-msg", "No encontramos ese modelo en la lista. ¡Escríbenos, quizás podamos conseguirlo!")]));
    more.style.display = lista.length > visibles ? "block" : "none";
  }

  function tarjeta(p) {
    // Si el dueño escribió un estado en la planilla, ese manda; si está vacío, se usa el stock automático.
    const manual = (p.estado || "").toLowerCase();
    const est = ESTADOS[manual] ? manual : (p.id in stock ? (stock[p.id] ? "disponible" : "agotado") : "consultar");
    const card = el("article", "cat-card");
    if (p.foto) { const im = el("img"); im.src = p.foto; im.alt = "Carcasa " + p.modelo; im.loading = "lazy"; im.onerror = () => im.replaceWith(el("div", "cat-ph", "✦")); card.append(im); }
    else card.append(el("div", "cat-ph", "✦"));
    const body = el("div", "cat-body");
    body.append(el("small", null, p.marca), el("h3", null, p.modelo));
    if (p.colores) body.append(el("small", null, "Colores: " + p.colores));
    const n = Number(p.precio.replace(/\D/g, ""));
    if (n > 0) body.append(el("div", "cat-price", "desde $" + n.toLocaleString("es-CL")));
    body.append(el("span", "cat-badge cat-" + est, ESTADOS[est]));
    if (p.nota) body.append(el("small", null, p.nota));
    const msg = est === "agotado"
      ? `¡Hola! Quiero consultar cuándo habrá carcasa para ${p.marca} ${p.modelo}.`
      : `¡Hola! Quiero cotizar una carcasa personalizada para ${p.marca} ${p.modelo}.`;
    const a = el("a", "button button-dark", est === "agotado" ? "Consultar reposición" : "Cotizar este modelo");
    a.href = `https://wa.me/${CAT_WA}?text=${encodeURIComponent(msg)}`; a.target = "_blank"; a.rel = "noopener";
    body.append(a); card.append(body);
    return card;
  }

  buscar.addEventListener("input", () => { q = buscar.value.trim().toLowerCase(); visibles = POR_PAGINA; dibujar(); });
  more.onclick = () => { visibles += POR_PAGINA; dibujar(); };
  dibujar();
}
iniciarCatalogo();
