// Lee la lista pública de carcasas del proveedor y guarda el estado en stock.json.
// Lo ejecuta GitHub Actions cada pocas horas (ver .github/workflows/actualizar-stock.yml).
const fs = require("fs");
const BASE = "https://sublipartner.cl/collections/carcasas/products.json";
const MIN_ESPERADO = 300; // si llegan menos productos, algo falló: no se sobrescribe nada

(async () => {
  const stock = {};
  for (let page = 1; page <= 10; page++) {
    const r = await fetch(`${BASE}?limit=250&page=${page}`, { headers: { "User-Agent": "CasaEstampa-catalogo (stock propio)" } });
    if (!r.ok) throw new Error("El proveedor respondió HTTP " + r.status);
    const { products } = await r.json();
    if (!products || !products.length) break;
    for (const p of products) stock[p.handle] = p.variants.some((v) => v.available);
    if (products.length < 250) break;
  }
  const ordenado = Object.fromEntries(Object.entries(stock).sort());
  const n = Object.keys(ordenado).length;
  if (n < MIN_ESPERADO) throw new Error(`Solo llegaron ${n} productos; no se actualiza stock.json.`);

  let previo = {};
  try { previo = JSON.parse(fs.readFileSync("stock.json", "utf8")); } catch {}
  if (JSON.stringify(previo.stock) === JSON.stringify(ordenado)) { console.log("Sin cambios."); return; }

  fs.writeFileSync("stock.json", JSON.stringify({ actualizado: new Date().toISOString(), stock: ordenado }, null, 1));
  console.log("stock.json actualizado con", n, "productos.");
})().catch((e) => { console.error(e); process.exit(1); });
