// 02/12 — 1.000 consultas de progresso por batelada. A primeira
// visita é medida à parte, antes de a grade ter células em cache.
import assert from "node:assert/strict";
import { distanciaNoCaminho, montarPista, PISTAS_OFICIAIS } from "../blocos.js";
import { sorteador } from "../fisica.js";
import { criarProgressoNoCaminho } from "../progresso.js";

const [id = "cima4", metodo = "grade"] = process.argv.slice(2);
const { pista, ok } = montarPista(PISTAS_OFICIAIS[id], { quantas: 1000 });
assert.ok(ok);
const sorte = sorteador(123456789), caminho = pista.caminho;
const origens = Array.from({ length: 1000 }, (_, i) => {
  const j = Math.floor(sorte() * (caminho.length - 1)), t = sorte();
  const lado = (sorte() - 0.5) * (i < 100 ? 3200 : 150);
  const [x, y] = caminho[j], [bx, by] = caminho[j + 1];
  const dx = bx - x, dy = by - y, l = Math.sqrt(dx * dx + dy * dy);
  return { x: x + dx * t, y: y + dy * t, ux: dx / l, uy: dy / l, lado };
});
const amostras = Array.from({ length: 32 }, (_, k) => origens.map(({ x, y, ux, uy, lado }) => {
  const d = lado + k * 2;
  return [x + ux * k - uy * d, y + uy * k + ux * d];
}));
const original = (ponto) => distanciaNoCaminho(pista, ponto);

if (metodo === "conferir") {
  const grade = criarProgressoNoCaminho(pista);
  for (const a of amostras) for (const ponto of a) assert.equal(grade(ponto), original(ponto));
  for (const ponto of caminho) assert.equal(grade(ponto), original(ponto));
  const exemplos = [
    [],
    [[10, 10]],
    [[0, 0], [0, 0], [192, 0], [192, 128], [0, 128]],
  ];
  for (const caminho of exemplos) {
    const pista = { caminho }, grade = criarProgressoNoCaminho(pista);
    for (const ponto of [[0, 0], [64, 64], [64, 64 + 1e-9], [64, 64 - 1e-9], [-64, -64], [192, 128]]) {
      assert.equal(grade(ponto), distanciaNoCaminho(pista, ponto));
    }
  }
  console.log(JSON.stringify({ pista: id, metodo, pontos: 32000 + caminho.length, igual: true }));
} else {
  assert.ok(metodo === "grade" || metodo === "original");
  const t = performance.now(), consultar = metodo === "grade" ? criarProgressoNoCaminho(pista) : original;
  const preparo = performance.now() - t;
  const duracoes = [];
  let assinatura = 0;
  for (const a of amostras) {
    const inicio = performance.now();
    let soma = 0;
    for (const ponto of a) soma += consultar(ponto);
    duracoes.push(performance.now() - inicio);
    assinatura += soma;
  }
  const fria = duracoes.shift();
  duracoes.sort((a, b) => a - b);
  const pct = (p) => duracoes[Math.floor(p * (duracoes.length - 1))];
  console.log(JSON.stringify({ pista: id, metodo, preparo, fria, p50: pct(0.5), p99: pct(0.99), assinatura }));
}
