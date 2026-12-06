import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [caminhoA, caminhoB] = process.argv.slice(2);
const A = await import(pathToFileURL(resolve(caminhoA, 'blocos.js')));
const B = await import(pathToFileURL(resolve(caminhoB, 'blocos.js')));

function ligarEmOrdem(blocos, conexoes) {
  const ligacoes = [], ocupadas = new Set();
  for (const a of blocos) conexoes.get(a.id).saidas.forEach((s, i) => {
    for (const b of blocos) {
      if (a === b) continue;
      const j = conexoes.get(b.id).entradas.findIndex((e, k) => !ocupadas.has(`${b.id}:${k}`) && A.conectados(s, e));
      if (j < 0) continue;
      ligacoes.push([a.id, b.id, i, j]);
      ocupadas.add(`${b.id}:${j}`);
      break;
    }
  });
  return ligacoes;
}

let semente = 56;
const sorteio = limite => {
  semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
  return Math.floor(semente / 2 ** 32 * limite);
};
const coordenadas = [-Infinity, -1e100, -(2 ** 52), -32, -16, -1.5, -0, 0, 1.5, 16, 32, 2 ** 52, 1e100, Infinity, NaN];
const deltas = [-1.5, -1.49, -1e-12, 0, 1e-12, 1.49, 1.5];
function ponta(x, y) {
  return { p: [x + deltas[sorteio(deltas.length)], y + deltas[sorteio(deltas.length)]], t: sorteio(4) * 0.012 };
}

for (let caso = 0; caso < 1500; caso++) {
  const x = coordenadas[sorteio(coordenadas.length)], y = coordenadas[sorteio(coordenadas.length)];
  const blocos = Array.from({ length: 24 }, (_, i) => ({ id: i % 23 }));
  const conexoes = new Map(blocos.map(b => [b.id, {
    entradas: Array.from({ length: sorteio(4) }, () => ponta(x, y)),
    saidas: Array.from({ length: sorteio(4) }, () => ponta(x, y)),
  }]));
  const esperado = ligarEmOrdem(blocos, conexoes);
  assert.deepEqual(A.ligarPontas(blocos, conexoes), esperado, `base, caso ${caso}`);
  assert.deepEqual(B.ligarPontas(blocos, conexoes), esperado, `candidata, caso ${caso}`);
}
console.log('1500 casos de encaixe iguais à varredura da v2.7');
