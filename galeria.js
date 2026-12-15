// Galería de trabajos y clientes — Casa Estampa
// 1) Guarda las fotos en la carpeta img/  2) Descríbelas en galeria.csv (columnas: foto,titulo,texto,nombre)
// Mientras galeria.csv no tenga filas, la sección queda oculta.
(function () {
  const GALERIA_CSV_URL = ""; // opcional: enlace CSV publicado de Google Sheets
  const sec = document.getElementById("galeria"), app = document.getElementById("galeria-app");
  if (!sec || !app) return;

  const CSS = `
#galeria-app{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
.gal-item{margin:0;background:#fff;border:1px solid var(--line,#efdfd3);border-radius:8px;overflow:hidden}
.gal-btn{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in}
.gal-btn img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
.gal-item figcaption{padding:12px 14px;font-size:13px}
.gal-item figcaption p{margin:0 0 6px;font-style:italic}
.gal-dlg{padding:14px;max-width:min(92vw,820px)}
.gal-dlg img{width:100%;max-height:75vh;object-fit:contain;display:block}
.gal-dlg p{margin:10px 0 0;font-size:14px}
.gal-x{position:absolute;top:8px;right:10px;width:34px;height:34px;border:0;border-radius:50%;background:#fffc;font-size:22px;cursor:pointer}`;

  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };

  function parse(text) {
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
    return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] || "").trim()])));
  }

  (async () => {
    let fotos;
    try {
      const r = await fetch(GALERIA_CSV_URL || "galeria.csv", { cache: "no-cache" });
      if (!r.ok) throw new Error();
      fotos = parse(await r.text()).filter((x) => x.foto);
    } catch { return; }
    if (!fotos.length) return;

    const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
    const dlg = el("dialog", "gal-dlg"), big = el("img"), cap = el("p"), x = el("button", "gal-x", "×");
    x.type = "button"; x.setAttribute("aria-label", "Cerrar"); x.onclick = () => dlg.close();
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.append(x, big, cap); document.body.append(dlg);

    fotos.forEach((f) => {
      const fig = el("figure", "gal-item"), btn = el("button", "gal-btn"), im = el("img");
      btn.type = "button"; im.src = f.foto; im.alt = f.titulo || "Trabajo de Casa Estampa"; im.loading = "lazy";
      btn.append(im);
      btn.onclick = () => { big.src = f.foto; big.alt = im.alt; cap.textContent = [f.titulo, f.texto].filter(Boolean).join(" — "); dlg.showModal(); };
      fig.append(btn);
      if (f.texto || f.nombre) {
        const c = el("figcaption");
        if (f.texto) c.append(el("p", null, "“" + f.texto + "”"));
        if (f.nombre) c.append(el("b", null, f.nombre));
        fig.append(c);
      }
      app.append(fig);
    });
    sec.hidden = false;
  })();
})();
