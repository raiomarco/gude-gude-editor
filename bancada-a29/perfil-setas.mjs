// perfil do laço de prepararSetas. uso: node perfil-setas.mjs <raiz> <pista> <voltas>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [raiz, id, voltas = "20"] = process.argv.slice(2);
const A = await import(pathToFileURL(`${raiz}/blocos.js`).href);
const F = await import(pathToFileURL(`${raiz}/fisica.js`).href);
const pasta = ["canhoes-198", "tudo-caro"].includes(id) ? "pistas-estresse" : "pistas-teste";
const def0 = A.ehOficial(id) ? A.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(`/tmp/gude-a29-w/banc/bancada/${pasta}/${id}.json`, "utf8"));
const pista = A.montarPista(def0, { quantas: 1000, lados: false, campo: 0 }).pista;
let amostras = 0, dentro = 0, n = 0, tg = 0, tl = 0;
function setas() {
  const lista = [], e = 110, t0 = performance.now(), direcao = F.direcoesDaPista(pista), vistos = new Set();
  tg += performance.now() - t0;
  const t1 = performance.now();
  pista.zonas.forEach((z, iz) => {
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    for (const q of z.poligono) { x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); }
    const yInicial = Math.ceil(y1 / e) * e;
    for (let x = Math.ceil(x1 / e) * e; x <= x2; x += e) for (let y = yInicial; y <= y2; y += e) {
      amostras++;
      const chave = x + "," + y;
      if (vistos.has(chave) || !A.dentroDoPoligono(x, y, z.poligono)) continue;
      vistos.add(chave); dentro++;
      const d = direcao(x, y);
      if (d && Number.isFinite(d.ux) && Number.isFinite(d.uy)) lista.push([x, y, d.ux, d.uy, false, iz]);
    }
  });
  tl += performance.now() - t1;
  n = lista.length;
}
const N = Number(voltas);
for (let i = 0; i < N; i++) setas();
console.log(JSON.stringify({ id, zonas: pista.zonas.length, setas: n, amostrasPorVolta: amostras / N, dentroPorVolta: dentro / N, gradeMs: +(tg / N).toFixed(2), lacoMs: +(tl / N).toFixed(2) }));
