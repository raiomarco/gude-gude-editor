// Uma tomada de tempo em processo novo. uso: node --expose-gc tempo.mjs <TA|TC> <pista> <rotulo>
import path from "node:path"; import fs from "node:fs";
import { definicaoDaPista } from "../pista.mjs";
const [arvore, id, rotulo] = process.argv.slice(2);
const B = await import(`${path.resolve(import.meta.dirname, "../../arvores")}/${arvore}/blocos.js`);
const load = Number(fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
const def = JSON.parse(JSON.stringify(definicaoDaPista(B, id)));
if (B.emSequencia(def.blocos)) def.blocos = B.encadear(def.blocos, 1000);
const casos = {};
let ultima = null;
function montar(caso, d, comAnterior = true) {
  const copia = JSON.parse(JSON.stringify(d));
  globalThis.gc();
  const t = performance.now();
  const a = B.montarPista(copia, { quantas: 1000, campo: B.TAMANHO_DO_CAMPO, anterior: comAnterior ? ultima : null });
  const total = performance.now() - t;
  (casos[caso] ??= []).push([total, globalThis.msLados]);
  ultima = a;
}
montar("abrir-fria", def, false);
for (let k = 0; k < 7; k++) montar("abrir", def, false);
montar("aquecer", def);
const n = def.blocos.length;
for (let k = 0; k < 7; k++) {
  const i = Math.floor(((k + 0.5) * n) / 7);
  for (const caso of ["girar", "soltar", "grupo"]) {
    const d = JSON.parse(JSON.stringify(def)), b = d.blocos[i];
    if (caso === "girar") b.params.giro = B.normalizarGiro((b.params.giro || 0) + 30);
    else for (const q of caso === "soltar" ? [b] : d.blocos.slice(Math.min(i, Math.max(0, n - 20)), Math.min(i, Math.max(0, n - 20)) + 20)) { q.x += 37; q.y += 21; }
    montar(caso, d); montar("desfazer", def);
  }
}
const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
delete casos.aquecer;
for (const [k, l] of Object.entries(casos)) console.log(JSON.stringify({ pista: id, rotulo, arvore, caso: k, n: l.length, montagem: +med(l.map((x) => x[0])).toFixed(3), lados: +med(l.map((x) => x[1])).toFixed(3), load1: load }));
