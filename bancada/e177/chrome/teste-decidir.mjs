// Testa a regra de decisão e os lotes da E177 no Chrome, sem navegador (1 s). uso: node teste-decidir.mjs
import assert from "node:assert/strict";
import { decidir, minimo } from "./decidir.mjs";
import { LOTES, PARTES, minutos, unidades } from "./lotes.mjs";
import { DE, ordemDoBloco } from "./tempo.mjs";

let semente = 7;
const acaso = () => { semente = (semente * 48271) % 2147483647; return semente / 2147483647 - 0.5; };

function abertura(bracos, pista, blocos, ms, { torto, ruido = 8 } = {}) {
  const l = [];
  for (let b = 1; b <= blocos; b++) for (const [i, tomada] of ordemDoBloco(b, bracos).entries()) {
    const lado = tomada[0], ab = 800 + (ms[lado] || 0) + ruido * acaso();
    const assinaturas = ["a0", "a1"];
    if (torto?.[0] === b && torto[1] === i) assinaturas[1] = "outra";
    l.push({
      tipo: "tomada", lote: "abertura", bracos, pista, cpu: 4, bloco: b, tomada, lado, assinaturas,
      res: { "clique até o 1º quadro (ms)": ab, "maior intervalo desde o clique (ms)": ab + 10, "montagem da simulação (ms)": ab - 120, "Largar (ms)": 4 + acaso() },
    });
  }
  return l;
}

function corrida(bracos, pista, blocos, ms, { torto, passos = 480, ruido = 0.5 } = {}) {
  const l = [];
  for (let b = 1; b <= blocos; b++) for (const [i, tomada] of ordemDoBloco(b, bracos).entries()) {
    const lado = tomada[0], passo = 20 + (ms[lado] || 0) + ruido * acaso(), n = Math.round((passos * 20) / passo);
    const assinaturas = Array.from({ length: Math.floor(n / 60) }, (_, k) => pista + k);
    if (torto?.[0] === b && torto[1] === i) assinaturas[2] = "outra";
    l.push({
      tipo: "tomada", lote: "corrida", bracos, pista, cpu: 4, bloco: b, tomada, lado, assinaturas,
      passosMs: Array.from({ length: n }, (_, k) => (k < DE ? 500 * Math.abs(acaso()) : passo)),
      res: { "passos andados": n, "passos por quadro": n / 300, "intervalo mediano (ms)": 65 + acaso(), "intervalo P95 (ms)": 85 + acaso(), "clique até o 1º quadro (ms)": 450 + 5 * acaso() },
    });
  }
  return l;
}

const ctrlAb = (ms = {}, blocos = 6) => abertura("BIA", "cima4", blocos, { A: 200, ...ms });
const ctrlCor = (ms = {}, blocos = 6) => corrida("BIA", "tudo-caro", blocos, { A: 1.5, ...ms });
const grupo = (l, i) => decidir(l)[i];
const prova = (g, pista, de, para) => g.provas.find((p) => p.pista === pista && p.de === de && p.para === para);
const casos = [];
const teste = (nome, f) => { f(); casos.push(nome); };

teste("k(n)", () => assert.deepEqual([5, 6, 8, 12].map(minimo), [5, 6, 7, 10]));
teste("abertura: ganho V->N e B->N", () => {
  const g = grupo([...ctrlAb(), ...abertura("VBN", "cima4", 6, { V: 400, B: 0, N: -380 })], 0);
  assert.equal(g.controle, "APROVADO");
  assert.equal(prova(g, "cima4", "B", "N").medidas[0].estado, "GANHO");
  assert.equal(prova(g, "cima4", "V", "N").medidas[0].estado, "GANHO");
});
teste("corrida: dentro do ruído B->N e ganho V->N", () => {
  const g = grupo([...ctrlCor(), ...corrida("VBN", "tudo-caro", 6, { V: 2.5, B: 0, N: 0 })], 1);
  assert.equal(g.controle, "APROVADO");
  assert.equal(prova(g, "tudo-caro", "B", "N").medidas[0].estado, "DENTRO DO RUÍDO");
  assert.equal(prova(g, "tudo-caro", "V", "N").medidas[0].estado, "GANHO");
});
teste("corrida: piora acusada", () => {
  const g = grupo([...ctrlCor(), ...corrida("VBN", "tudo-caro", 6, { N: 2.2 })], 1);
  assert.equal(prova(g, "tudo-caro", "B", "N").medidas[0].estado, "PIORA");
});
teste("incompleto", () => {
  const g = grupo([...ctrlCor(), ...corrida("VBN", "tudo-caro", 5, { N: -2 })], 1);
  assert.equal(prova(g, "tudo-caro", "B", "N").medidas[0].estado, "INCOMPLETO");
});
teste("sem controle não vale", () => {
  const g = grupo(corrida("VBN", "tudo-caro", 6, { N: -2 }), 1);
  assert.match(prova(g, "tudo-caro", "B", "N").medidas[0].notas.join(), /ainda não vale/);
});
teste("controle cego anula", () => {
  const g = grupo([...ctrlCor({ A: 0 }), ...corrida("VBN", "tudo-caro", 6, { N: -2 })], 1);
  assert.match(g.controle, /não acusou/);
  assert.match(prova(g, "tudo-caro", "B", "N").medidas[0].estado, /cego/);
});
teste("igual que difere anula", () => {
  const g = grupo([...ctrlAb({ I: -250 }), ...abertura("VBN", "cima4", 6, { N: -380 })], 0);
  assert.match(g.controle, /igual contra igual/);
  assert.match(prova(g, "cima4", "B", "N").medidas[0].estado, /SEM VALIDADE/);
});
teste("controle repetido pede 12", () => {
  assert.equal(grupo(ctrlCor({}, 9), 1).controle, "INCOMPLETO");
  assert.equal(grupo(ctrlCor({}, 12), 1).controle, "APROVADO");
});
teste("física diferente anula", () => {
  const g = grupo([...ctrlCor(), ...corrida("VBN", "tudo-caro", 6, { N: 0 }, { torto: [3, 1] })], 1);
  assert.match(prova(g, "tudo-caro", "B", "N").medidas[0].estado, /física diferente/);
});
teste("bloco curto deixa controle incompleto", () => {
  const l = ctrlCor();
  for (const x of l) if (x.bloco === 2) x.passosMs.length = DE + 10;
  assert.equal(grupo(l, 1).controle, "INCOMPLETO");
});
teste("bloco pela metade não conta", () => {
  const g = grupo([...ctrlCor(), ...corrida("VBN", "tudo-caro", 6, {}).slice(0, -1)], 1);
  assert.equal(prova(g, "tudo-caro", "B", "N").medidas[0].n, 5);
});
teste("unidades: nomes únicos, espelhadas e <= 60 min", () => {
  const us = unidades("tudo");
  assert.equal(new Set(us.map((u) => u.nome)).size, us.length);
  assert(minutos(us) <= 60, `tudo passou de 60 min: ${minutos(us)} min`);
  assert.deepEqual(ordemDoBloco(1, "VBN"), ["V1", "B1", "N1", "N2", "B2", "V2"]);
  assert.deepEqual(Object.keys(LOTES), ["CA", "A4", "CC", "T4"]);
  assert.deepEqual(PARTES.tudo, ["CA", "A4", "CC", "T4"]);
});

console.log(`${casos.length} testes passaram`);
