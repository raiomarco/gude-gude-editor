// Dimensiona o resto do quadro do arrasto e a montagem completa do soltar.
// uso: node perfil-extra.mjs <base> <cand> <pista>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [base, cand, id] = process.argv.slice(2);
const A = await import(pathToFileURL(`${base}/blocos.js`).href + "?a");
const B = await import(pathToFileURL(`${cand}/blocos.js`).href + "?b");
const A2 = await import(pathToFileURL(`${base}/blocos.js`).href + "?a2");
const F = await import(pathToFileURL(`${base}/fisica.js`).href);
const pasta = ["canhoes-198", "tudo-caro"].includes(id) ? "pistas-estresse" : "pistas-teste";
const def0 = A.ehOficial(id) ? A.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(`/tmp/gude-a29-w/banc/bancada/${pasta}/${id}.json`, "utf8"));
function rascunhoDe(M) {
  const r = JSON.parse(JSON.stringify({ nome: def0.nome, tema: def0.tema, blocos: def0.blocos, jogo: def0.jogo || null }));
  if (M.emSequencia(r.blocos)) r.blocos = M.encadear(r.blocos);
  for (const b of r.blocos) b.params = { ...M.parametrosDoBloco(b.tipo, b.params), giro: M.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return r;
}
const ra = rascunhoDe(A), rb = rascunhoDe(B), ra2 = rascunhoDe(A2);
const med = (v) => { const o = [...v].sort((a, b) => a - b); return o[o.length >> 1]; };
// o mesmo laço de prepararSetas (editor.js), sem o DOM
function setas(pista) {
  const lista = [], e = 110, direcao = F.direcoesDaPista(pista), vistos = new Set();
  pista.zonas.forEach((z, iz) => {
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    for (const q of z.poligono) { x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); }
    const yInicial = Math.ceil(y1 / e) * e;
    for (let x = Math.ceil(x1 / e) * e; x <= x2; x += e) for (let y = yInicial; y <= y2; y += e) {
      const chave = x + "," + y;
      if (vistos.has(chave) || !A.dentroDoPoligono(x, y, z.poligono)) continue;
      vistos.add(chave);
      const d = direcao(x, y);
      if (d && Number.isFinite(d.ux) && Number.isFinite(d.uy)) lista.push([x, y, d.ux, d.uy, false, iz]);
    }
  });
  return lista;
}
const t = { setas: [], compA: [], compB: [], compA2: [], chave: [], foto: [] };
const pista = A.montarPista(ra, { quantas: 1000, lados: false, campo: A.TAMANHO_DO_CAMPO }).pista;
for (let i = 0; i < 12; i++) { const t0 = performance.now(); setas(pista); t.setas.push(performance.now() - t0); }
const comp = (M, r) => { const t0 = performance.now(); M.montarPista(r, { quantas: 1000, campo: M.TAMANHO_DO_CAMPO }); return performance.now() - t0; };
for (let i = 0; i < 4; i++) { comp(A, ra); comp(B, rb); comp(A2, ra2); }
for (let i = 0; i < 21; i++) {
  ra.blocos[5].x += 3; rb.blocos[5].x += 3; ra2.blocos[5].x += 3;
  if (i % 2) { t.compA.push(comp(A, ra)); t.compB.push(comp(B, rb)); t.compA2.push(comp(A2, ra2)); }
  else { t.compA2.push(comp(A2, ra2)); t.compB.push(comp(B, rb)); t.compA.push(comp(A, ra)); }
  let t0 = performance.now(); A.chaveDaMontagem(ra); t.chave.push(performance.now() - t0);
  t0 = performance.now(); JSON.stringify({ tema: ra.tema, blocos: ra.blocos }); t.foto.push(performance.now() - t0);
}
const a = med(t.compA), b = med(t.compB), a2 = med(t.compA2);
console.log(JSON.stringify({ id, setasMs: +med(t.setas).toFixed(2), completaBase: +a.toFixed(1), completaCand: +b.toFixed(1), completaBase2: +a2.toFixed(1),
  ganhoCompleta: +(100 * (b / ((a + a2) / 2) - 1)).toFixed(1), ruidoAA: +(100 * Math.abs(a - a2) / ((a + a2) / 2)).toFixed(1), chaveMs: +med(t.chave).toFixed(3), fotoMs: +med(t.foto).toFixed(3), load1: readFileSync("/proc/loadavg", "utf8").split(" ")[0] }));
