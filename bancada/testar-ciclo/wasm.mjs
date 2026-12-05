// Isola a memória linear do Rapier, sem abas, desenho ou canvases.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const repo = process.argv[2];
assert.ok(repo, "Informe a árvore local da v2.7.");
const estresse = JSON.parse(await readFile(new URL("../pistas-estresse/longa.json", import.meta.url), "utf8"));
const ler = nome => import(pathToFileURL(resolve(repo, nome)).href);
const nativo = WebAssembly.instantiate;
let memoria;
WebAssembly.instantiate = async (...args) => {
  const retorno = await nativo(...args);
  memoria = (retorno.instance || retorno).exports.memory;
  return retorno;
};
const { default: rapier } = await ler("rapier2d-compat-0.14.0.es.js");
const { PISTAS_OFICIAIS, montarPista } = await ler("blocos.js");
const { criarSimulacao, liberar } = await ler("fisica.js");
await rapier.init();
for (const def of [PISTAS_OFICIAIS.cima4, estresse]) {
  const analise = montarPista(def, { quantas: 1000 });
  assert.equal(analise.ok, true);
  const amostras = [];
  for (let i = 1; i <= 30; i++) {
    const sim = criarSimulacao(rapier, analise.pista, { quantas: 200, semente: 123456789 });
    const dentro = memoria.buffer.byteLength;
    liberar(sim);
    assert.equal(sim.mundo, null);
    if ([1, 10, 20, 30].includes(i)) {
      amostras.push({ ciclo: i, dentro, fora: memoria.buffer.byteLength });
    }
  }
  console.log(JSON.stringify({ pista: def.nome, amostras }));
}
