// O Testar com final, sem final e a troca de relógio na primeira chegada.
import assert from "node:assert/strict";
import * as F from "../fisica.js";
import * as blocos from "../blocos.js";
import { frenteDoMapa, pistaVisivel } from "../mapa-caindo.js";
import RAPIER from "../rapier2d-compat-0.14.0.es.js";
import { montarPistaDaBancada, SEMENTE } from "./pista.mjs";

await RAPIER.init();
const pista = montarPistaDaBancada(blocos, "cima1");
const { entrada } = pista.blocos.find((b) => b.temChegada);
const [x, y] = entrada.p;
const lugares = F.lugaresNoCheckpoint(pista, [x - 100 * Math.cos(entrada.t), y - 100 * Math.sin(entrada.t)], 30);
let esperado;
for (const versao of ["integral", "ingenua", "otimizada", "otimizada"]) {
  const sim = F.criarSimulacao(RAPIER, pista, { quantas: 30, lugares, semente: SEMENTE, mapaCaindo: { versao } });
  const m = sim.mapaCaindo;
  for (let k = 0; k < 60; k++) F.passo(sim);
  assert.equal(m.inicio, null);
  F.largar(sim);
  while (!sim.chegaram.length && sim.passos < 960) F.passo(sim);
  assert(sim.chegaram.length > 0);
  assert.equal(m.inicio, null);
  const primeiro = sim.passos, passosDosCortes = [];
  for (let k = 1; k <= 3600; k++) {
    const antes = m.apagados;
    F.passo(sim);
    assert.equal(m.inicio, primeiro);
    assert(m.apagados === antes || m.apagados === antes + 1);
    if (m.apagados > antes) passosDosCortes.push(k);
    if (k === 1800) assert.equal(frenteDoMapa(sim).distancia, m.comprimento / 2);
    if (k < 3600) assert(m.apagados < m.ordem.length);
  }
  assert.deepEqual(m.cortes, passosDosCortes);
  assert.equal(frenteDoMapa(sim).progresso, 1);
  assert.equal(pistaVisivel(sim).pisos.length, 0);
  assert.equal(pistaVisivel(sim).paredes.length, 0);
  assert.equal(pistaVisivel(sim).chegada, null);
  assert.equal(sim.mundo.colliders.len(), 0);
  assert(pista.pisos.length > 0 && pista.chegada);
  const atual = JSON.stringify([F.assinatura(sim), sim.quedas, passosDosCortes]);
  if (esperado) assert.equal(atual, esperado);
  esperado = atual;
  console.log(`${versao} · primeiro no passo ${primeiro} · ${passosDosCortes.length} cortes · último no passo 3600 · assinatura ${F.assinatura(sim)}`);
  F.liberar(sim);
}

const semFinal = blocos.montarPista({ blocos: blocos.PISTAS_OFICIAIS.cima1.blocos.slice(0, -1) }).pista;
const sim = F.criarSimulacao(RAPIER, semFinal, { quantas: 0, mapaCaindo: {} });
F.largar(sim);
F.iniciarMapaCaindo(sim);
for (let k = 0; k < 3600; k++) F.passo(sim);
assert.equal(sim.mapaCaindo.apagados, sim.mapaCaindo.ordem.length);
assert.equal(sim.mundo.colliders.len(), 0);
F.liberar(sim);
console.log("OK · chave imediata e pista sem final");
