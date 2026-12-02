// 02/12 — Um trecho que não vence a projeção ainda pode mudar o limite do balde.
// Confere a lista inteira de candidatos, inclusive a ordem nos empates.
import assert from "node:assert/strict";
import { criarIndiceDeProgresso, LADO_DA_CELULA, segmentosDoCaminho, selecionarSegmentos } from "../../progresso.js";
import { montarPista, PISTAS_OFICIAIS } from "../../blocos.js";
import { definicao } from "../parede-cenarios.mjs";
import { sorteador } from "../../fisica.js";
const sortear = sorteador(123456789), lado = LADO_DA_CELULA;
for (const id of [...Object.keys(PISTAS_OFICIAIS), "longa", "empates"]) {
  const caminho = id === "empates" ? [[-64, 0], [64, 0], [64, 64], [-64, 64], [-64, 0], [64, 0], [64, 0],
    [64, 64], [-64, 64], [-64, 0], [-64, 64], [64, 64], [64, 0], [-64, 0]]
    : montarPista(definicao(id), { quantas: 1000 }).pista?.caminho;
  assert(caminho?.length, id);
  const segmentos = segmentosDoCaminho(caminho), buscar = criarIndiceDeProgresso(segmentos), chaves = new Set();
  for (const [x, y] of caminho) {
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) chaves.add(`${Math.floor(x / lado) + i},${Math.floor(y / lado) + j}`);
    for (let n = 0; n < 2; n++) chaves.add(`${Math.floor(x / lado + 1000 * (sortear() - 0.5))},${Math.floor(y / lado + 1000 * (sortear() - 0.5))}`);
  }
  for (const chave of chaves) {
    const [i, j] = chave.split(",").map(Number), atual = buscar(i, j), antes = selecionarSegmentos(segmentos, i, j);
    assert(atual.length === antes.length && atual.every((s, k) => s === antes[k]), id + "/" + chave);
  }
  console.log(id, chaves.size);
}
