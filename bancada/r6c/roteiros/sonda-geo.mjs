import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as base from "./base/blocos.js";
import * as candidata from "./candidata/blocos.js";

const def = JSON.parse(readFileSync(new URL("./portal-bumper-v295.json", import.meta.url)));
const cacheDoArrasto = new WeakMap();
const resultados = [];
for (const jogo of ["2.9", "2.95", "2.9"]) {
  def.jogo = jogo;
  const options = { quantas: 1000, lados: false, encontros: false };
  const referencia = base.montarPista(structuredClone(def), options).pista;
  const atual = candidata.montarPista(def, { ...options, cacheDoArrasto }).pista;
  for (const campo of ["jogo", "paredes", "pisos", "portais", "saidasDePortal", "bumpers", "caminho"]) {
    assert.deepStrictEqual(atual[campo], referencia[campo], campo);
  }
  const chao = candidata.chaoParaChoques(def.blocos, jogo);
  assert.deepStrictEqual(chao.pisos, referencia.pisos);
  assert.deepStrictEqual(chao.canhoes, referencia.canhoes);
  const [portal] = atual.portais;
  const { entrada } = atual.blocos.find(b => b.id === portal.bloco);
  const comprimento = Math.hypot(portal.centro[0] - entrada.p[0], portal.centro[1] - entrada.p[1]);
  resultados.push({ jogo, comprimento, chave: candidata.chaveDaMontagem(def) });
}
assert.equal(resultados[0].chave, resultados[2].chave);
assert.notEqual(resultados[0].chave, resultados[1].chave);
assert.deepStrictEqual(resultados.map(r => r.comprimento), [136.5, 710, 136.5]);
console.log(JSON.stringify(resultados.map(({jogo, comprimento}) => ({jogo, comprimento}))));
