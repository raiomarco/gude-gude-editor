// Confere a leitura e a escrita da pista de peças v2.7 no formato 8.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const pista = JSON.parse(readFileSync(new URL('../pistas-teste/pecas-v25.json', import.meta.url)));
const saidas = [];
for (const repo of process.argv.slice(2)) {
  const C = await import(pathToFileURL(path.resolve(repo, 'codigo.js')).href);
  const texto = C.codificar(pista, 'Bancada', {so:'aritmetico'});
  const lida = C.lerPista(texto);
  assert(lida.analise.ok);
  assert.equal(C.codificar(lida.pista, 'Bancada', {so:'aritmetico'}), texto);
  saidas.push(texto);
}
assert(saidas.length === 2 && saidas[0] === saidas[1]);
console.log(JSON.stringify({formato:8, iguais:true, blocos:pista.blocos.length, caracteres:saidas[0].length}));
