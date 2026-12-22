// perfil só da montagem rápida (um bloco movido por quadro). uso: node perfil-cand.mjs <raiz> <pista> <quadros> <encontros 0|1> <reuso 0|1>
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [raiz, id, nq, enc, reuso] = process.argv.slice(2);
const B = await import(pathToFileURL(`${raiz}/blocos.js`).href);
const pasta = ["canhoes-198", "tudo-caro"].includes(id) ? "pistas-estresse" : "pistas-teste";
const def0 = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(`/tmp/gude-a29-w/banc/bancada/${pasta}/${id}.json`, "utf8"));
const r = JSON.parse(JSON.stringify({ nome: def0.nome, tema: def0.tema, blocos: def0.blocos, jogo: def0.jogo || null }));
if (B.emSequencia(r.blocos)) r.blocos = B.encadear(r.blocos);
for (const b of r.blocos) b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: B.normalizarGiro(Number(b.params && b.params.giro) || 0) };
const alvo = r.blocos[r.blocos.length >> 1];
const t = [];
for (let i = 0; i < Number(nq); i++) {
  alvo.x += i % 2 ? -10 : 10;
  const t0 = performance.now();
  B.montarPista(r, { quantas: 1000, lados: false, campo: B.TAMANHO_DO_CAMPO, encontros: enc === "1", ...(reuso === "1" ? { reuso: true } : {}) });
  t.push(performance.now() - t0);
}
t.sort((a, b) => a - b);
console.log(id, "mediana", t[t.length >> 1].toFixed(2), "ms");
