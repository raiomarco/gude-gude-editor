// uso: node grade.mjs <repo> <pista> [frio|quente]  — montarGrade original x versão de laço único (mesmo Map)
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFileSync } from "node:fs";
const repo = path.resolve(process.argv[2]); const id = process.argv[3]; const modo = process.argv[4] || "frio";
const B = await import(pathToFileURL(path.join(repo, "blocos.js")).href);
const def = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url), "utf8"));
const pista = B.montarPista(def, { quantas: 1000 }).pista;
const CELULA_PADRAO = 120;
function original(zonas, folga = 0, CELULA = CELULA_PADRAO) {
  const grade = new Map();
  zonas.forEach((z, indice) => {
    const xs = z.poligono.map((p) => p[0]), ys = z.poligono.map((p) => p[1]);
    for (let i = Math.floor((Math.min(...xs) - folga) / CELULA); i <= Math.floor((Math.max(...xs) + folga) / CELULA); i++) {
      for (let j = Math.floor((Math.min(...ys) - folga) / CELULA); j <= Math.floor((Math.max(...ys) + folga) / CELULA); j++) {
        const k = i * 65536 + j;
        if (!grade.has(k)) grade.set(k, []);
        grade.get(k).push(indice);
      }
    }
  });
  return grade;
}
function novo(zonas, folga = 0, CELULA = CELULA_PADRAO) {
  const grade = new Map();
  for (let indice = 0; indice < zonas.length; indice++) {
    const p = zonas[indice].poligono;
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
    for (let n = 0; n < p.length; n++) { const q = p[n]; x1 = Math.min(x1, q[0]); x2 = Math.max(x2, q[0]); y1 = Math.min(y1, q[1]); y2 = Math.max(y2, q[1]); }
    const i0 = Math.floor((x1 - folga) / CELULA), i1 = Math.floor((x2 + folga) / CELULA), j0 = Math.floor((y1 - folga) / CELULA), j1 = Math.floor((y2 + folga) / CELULA);
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const k = i * 65536 + j;
        const l = grade.get(k);
        if (l) l.push(indice); else grade.set(k, [indice]);
      }
    }
  }
  return grade;
}
const BEIRADA = 14;  // só para o tamanho da folga; o valor exato não importa para a comparação
const entradas = [["zonas", pista.zonas || [], 0], ["pisos", (pista.pisos || []).map((p) => ({ poligono: p })), BEIRADA + 2]];
const t = (f) => { const a = performance.now(); const r = f(); return [performance.now() - a, r]; };
const cmp = (a, b) => a.size === b.size && [...a].every(([k, v], n) => { const w = b.get(k); return w && w.length === v.length && w.every((x, i) => x === v[i]); }) && [...a.keys()].join() === [...b.keys()].join();
if (modo === "frio") {
  const ordem = process.argv[5] === "novo" ? ["novo", "original"] : ["original", "novo"];
  const out = {};
  for (const f of ordem) { let s = 0; for (const [nome, e, folga] of entradas) { const [ms] = t(() => (f === "original" ? original : novo)(e, folga)); s += ms; out[f + "_" + nome] = +ms.toFixed(1); } out[f] = +s.toFixed(1); }
  console.log(id, JSON.stringify(out), "vértices zonas", pista.zonas.reduce((s, z) => s + z.poligono.length, 0), "zonas", pista.zonas.length);
} else {
  for (const [nome, e, folga] of entradas) {
    const a = original(e, folga), b = novo(e, folga);
    console.log(id, nome, "igual:", cmp(a, b), "células", a.size);
    const med = (f) => { const v = []; for (let i = 0; i < 15; i++) v.push(t(() => f(e, folga))[0]); v.sort((x, y) => x - y); return +v[7].toFixed(1); };
    console.log("   quente original", med(original), "novo", med(novo));
  }
}
