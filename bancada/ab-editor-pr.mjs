// Compara o código ou a montagem de 200 peças soltas. Use a CPU 2 no surge.
// Uso: node bancada/ab-editor-pr.mjs <codigo|montagem> ORIGINAL PR [V1.95]
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [acao, ...raizes] = process.argv.slice(2);
assert(["codigo", "montagem"].includes(acao) && raizes.length >= 2 &&
  raizes.length <= (acao === "codigo" ? 3 : 2), "Informe a ação e os caminhos das versões.");
const versoes = await Promise.all(raizes.map(async (raiz) => {
  const url = (nome) => pathToFileURL(resolve(raiz, nome)).href;
  const [B, C] = await Promise.all([import(url('blocos.js')), import(url('codigo.js'))]);
  const blocos = Array.from({ length: 200 }, (_, i) => B.blocoNovo(
    i === 0 ? 'comeco' : i === 199 ? 'final' : 'reta',
    i + 1, (i % 20) * 1400 - 14000, Math.floor(i / 20) * 1400, 0,
  ));
  const pista = { nome: 'Bancada', tema: 'classico', blocos };
  return () => acao === 'codigo' ? C.codificar(pista, 'Bancada') : B.montarPista(pista, { quantas: 1000, lados: false });
}));
const amostras = raizes.map(() => []);
let esperado;
for (let rodada = -2; rodada < 7; rodada++) {
  const ordem = [...versoes.keys()];
  if (rodada % 2) ordem.reverse();
  for (const i of ordem) {
    const t = performance.now();
    const resultado = versoes[i]();
    const ms = performance.now() - t;
    if (acao === 'codigo' && i < 2) {
      esperado ??= resultado;
      assert.equal(resultado, esperado);
    } else if (acao === 'montagem') {
      esperado ??= resultado.ok;
      assert.equal(resultado.ok, esperado);
    }
    if (rodada >= 0) amostras[i].push(ms);
  }
}
console.log(JSON.stringify({ acao, amostras, medianas: amostras.map(a => [...a].sort((x,y) => x-y)[3]) }));
