// Perfil do gesto "arrastar UM bloco": o que o editor roda por quadro fora do canvas.
// uso: node perfil-arrasto.mjs <raiz do produto> <pista> [quadros]
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const [raiz, id, nq = "60"] = process.argv.slice(2);
const B = await import(pathToFileURL(`${raiz}/blocos.js`).href);
const def0 = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id]
  : JSON.parse(readFileSync(`/tmp/gude-a29-w/banc/bancada/${["canhoes-198", "tudo-caro", "longa", "diagonal", "roletas", "funis"].includes(id) ? "pistas-estresse" : "pistas-teste"}/${id}.json`, "utf8"));
const rascunho = JSON.parse(JSON.stringify({ nome: def0.nome, tema: def0.tema, blocos: def0.blocos, jogo: def0.jogo || null }));
if (B.emSequencia(rascunho.blocos)) rascunho.blocos = B.encadear(rascunho.blocos);
for (const b of rascunho.blocos) b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: B.normalizarGiro(Number(b.params && b.params.giro) || 0) };
const med = (v) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
const N = Number(nq);
const rapida = () => B.montarPista(rascunho, { quantas: 1000, lados: false, campo: B.TAMANHO_DO_CAMPO, encontros: true });
const completa = () => B.montarPista(rascunho, { quantas: 1000, campo: B.TAMANHO_DO_CAMPO });
for (let i = 0; i < 8; i++) rapida();
const alvo = rascunho.blocos[rascunho.blocos.length >> 1];
const t = { rapida: [], completa: [], chave: [], foto: [], enc: [] };
for (let i = 0; i < N; i++) {
  alvo.x += i % 2 ? -10 : 10;
  let t0 = performance.now(); const a = rapida(); t.rapida.push(performance.now() - t0); t.enc.push(a.pista.msDosEncontros);
}
for (let i = 0; i < Math.max(8, N >> 2); i++) {
  alvo.x += i % 2 ? -10 : 10;
  let t0 = performance.now(); completa(); t.completa.push(performance.now() - t0);
  t0 = performance.now(); B.chaveDaMontagem(rascunho); t.chave.push(performance.now() - t0);
  t0 = performance.now(); JSON.stringify({ tema: rascunho.tema, blocos: rascunho.blocos }); t.foto.push(performance.now() - t0);
}
const an = rapida();
console.log(JSON.stringify({ id, blocos: rascunho.blocos.length, paredes: an.pista.paredes.length, pisos: an.pista.pisos.length, zonas: an.pista.zonas.length,
  rapida: +med(t.rapida).toFixed(2), encontros: +med(t.enc).toFixed(2), completa: +med(t.completa).toFixed(2), chave: +med(t.chave).toFixed(3), foto: +med(t.foto).toFixed(3), load1: readFileSync("/proc/loadavg", "utf8").split(" ")[0] }));
