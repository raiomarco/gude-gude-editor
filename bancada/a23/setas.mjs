// uso: node setas.mjs <repo> <pista> — prepararSetas (editor.js:3020) original x caixa calculada uma vez
import { pathToFileURL } from "node:url"; import path from "node:path"; import { readFileSync } from "node:fs";
const repo = path.resolve(process.argv[2]), id = process.argv[3];
const B = await import(pathToFileURL(path.join(repo, "blocos.js")).href), F = await import(pathToFileURL(path.join(repo, "fisica.js")).href);
const def = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url), "utf8"));
const analise = B.montarPista(def, { quantas: 1000 });
const { dentroDoPoligono } = B;
function original() {
  const setas = [];
  const e = 110, direcao = F.direcoesDaPista(analise.pista), vistos = new Set();
  analise.pista.zonas.forEach((z, iz) => {
    const xs = z.poligono.map((q) => q[0]), ys = z.poligono.map((q) => q[1]);
    for (let x = Math.ceil(Math.min(...xs) / e) * e; x <= Math.max(...xs); x += e) for (let y = Math.ceil(Math.min(...ys) / e) * e; y <= Math.max(...ys); y += e) {
      const chave = x + "," + y;
      if (vistos.has(chave) || !dentroDoPoligono(x, y, z.poligono)) continue;
      vistos.add(chave);
      const d = direcao(x, y);
      if (d && Number.isFinite(d.ux) && Number.isFinite(d.uy)) setas.push([x, y, d.ux, d.uy, false, iz]);
    }
  });
  return setas;
}
function novo() {
  const setas = [];
  const e = 110, direcao = F.direcoesDaPista(analise.pista), vistos = new Set();
  analise.pista.zonas.forEach((z, iz) => {
    const p = z.poligono;
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    for (let n = 0; n < p.length; n++) { const q = p[n]; x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); }
    const xi = Math.ceil(x1 / e) * e, yi = Math.ceil(y1 / e) * e;
    for (let x = xi; x <= x2; x += e) for (let y = yi; y <= y2; y += e) {
      const chave = x + "," + y;
      if (vistos.has(chave) || !dentroDoPoligono(x, y, p)) continue;
      vistos.add(chave);
      const d = direcao(x, y);
      if (d && Number.isFinite(d.ux) && Number.isFinite(d.uy)) setas.push([x, y, d.ux, d.uy, false, iz]);
    }
  });
  return setas;
}
const t = (f) => { const a = performance.now(); const r = f(); return [performance.now() - a, r]; };
const [m0, a] = t(original), [m1, b] = t(novo);
console.log(id, "1ª chamada (fria) original", m0.toFixed(1), "novo", m1.toFixed(1), "setas", a.length, "iguais", JSON.stringify(a) === JSON.stringify(b));
const med = (f) => { const v = []; for (let i = 0; i < 15; i++) v.push(t(f)[0]); v.sort((x, y) => x - y); return v[7].toFixed(1); };
console.log("   quente original", med(original), "novo", med(novo));
