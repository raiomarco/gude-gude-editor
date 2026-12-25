// Testa a regra de decisão e os lotes do F195 no Chrome, sem navegador. uso: node teste-decidir.mjs
import assert from "node:assert/strict";
import { decidir, minimo } from "./decidir.mjs";
import { PARTES, minutos, unidades } from "./lotes.mjs";
import { ordemDoBloco } from "./tempo.mjs";

let semente = 13;
const acaso = () => { semente = (semente * 48271) % 2147483647; return semente / 2147483647 - 0.5; };

function abertura(motor, cpu, bracos, pista, blocos, ms, { ruido = 6 } = {}) {
  const l = [];
  for (let b = 1; b <= blocos; b++) {
    for (const [i, tomada] of ordemDoBloco(b, bracos).entries()) {
      const lado = tomada[0], d = ms[lado] || {};
      const q1 = 120 + (d.q1 ?? d.tudo ?? 0) + ruido * acaso();
      const s1 = 600 + (d.s1 ?? d.tudo ?? 0) + ruido * acaso();
      const q2 = 90 + (d.q2 ?? d.tudo ?? 0) + ruido * acaso();
      const s2 = 300 + (d.s2 ?? d.tudo ?? 0) + ruido * acaso();
      l.push({
        tipo: "tomada", motor, cpu, bracos, pista, bloco: b, posicao: i + 1, tomada, lado,
        res: {
          "1ª: clique até 1º quadro (ms)": q1,
          "1ª: clique até simulação pronta (ms)": s1,
          "2ª: clique até 1º quadro (ms)": q2,
          "2ª: clique até simulação pronta (ms)": s2,
          "1ª: até teste.sim pronto (ms)": s1 - 20,
          "2ª: até teste.sim pronto (ms)": s2 - 20,
          "1ª: maior bloqueio (ms)": 80 + acaso(),
          "2ª: maior bloqueio (ms)": 60 + acaso(),
        },
      });
    }
  }
  return l;
}

const ctrl = (motor, cpu, ms = {}, blocos = 6) => abertura(motor, cpu, "VIA", "cima1", blocos, { A: { tudo: 120 }, ...ms });
const grupo = (l, motor, cpu) => decidir(l).find((g) => g.motor === motor && g.cpu === cpu);
const prova = (g, pista, de, para) => g.provas.find((p) => p.pista === pista && p.de === de && p.para === para);
const casos = [];
const teste = (nome, f) => { f(); casos.push(nome); };

teste("k(n)", () => assert.deepEqual([4, 5, 6, 8, 12].map(minimo), [5, 5, 6, 7, 10]));
teste("ganho em simulação pronta + piora no 1º quadro acusados juntos", () => {
  const g = grupo([
    ...ctrl("software", 4),
    ...abertura("software", 4, "VC", "tudo-caro", 6, { C: { q1: +35, s1: -110, q2: +20, s2: -90 } }),
  ], "software", 4);
  assert.equal(g.controle, "APROVADO");
  const p = prova(g, "tudo-caro", "V", "C");
  assert.equal(p.medidas[0].estado, "PIORA");
  assert.match(p.medidas[0].notas.join(), /1º quadro ficou mais lento/);
  assert.equal(p.medidas[1].estado, "GANHO");
  assert.equal(p.medidas[2].estado, "PIORA");
  assert.equal(p.medidas[3].estado, "GANHO");
});
teste("dentro do ruído na placa", () => {
  const g = grupo([
    ...ctrl("placa", 4),
    ...abertura("placa", 4, "VC", "cima1", 6, { C: { tudo: 0 } }),
  ], "placa", 4);
  assert.equal(g.controle, "APROVADO");
  const p = prova(g, "cima1", "V", "C");
  assert.equal(p.medidas[0].estado, "DENTRO DO RUÍDO");
  assert.equal(p.medidas[1].estado, "DENTRO DO RUÍDO");
});
teste("incompleto com menos de 6 blocos", () => {
  const g = grupo([
    ...ctrl("software", 4),
    ...abertura("software", 4, "BM", "tudo-caro", 4, { M: { s1: -100 } }),
  ], "software", 4);
  assert.equal(prova(g, "tudo-caro", "B", "M").medidas[1].estado, "INCOMPLETO");
});
teste("sem controle não vale", () => {
  const g = grupo(abertura("software", 4, "VC", "tudo-caro", 6, { C: { s1: -100 } }), "software", 4);
  assert.match(prova(g, "tudo-caro", "V", "C").medidas[1].notas.join(), /ainda não vale/);
});
teste("controle cego anula", () => {
  const g = grupo([
    ...ctrl("software", 4, { A: { tudo: 0 } }),
    ...abertura("software", 4, "VC", "tudo-caro", 6, { C: { s1: -100 } }),
  ], "software", 4);
  assert.match(g.controle, /não acusou/);
  assert.match(prova(g, "tudo-caro", "V", "C").medidas[1].estado, /cego/);
});
teste("igual que difere anula", () => {
  const g = grupo([
    ...ctrl("placa", 1, { I: { tudo: -60 } }),
    ...abertura("placa", 1, "VC", "tudo-caro", 6, { C: { s1: -100 } }),
  ], "placa", 1);
  assert.match(g.controle, /igual contra igual/);
  assert.match(prova(g, "tudo-caro", "V", "C").medidas[1].estado, /SEM VALIDADE/);
});
teste("controle repetido pede 12", () => {
  assert.equal(grupo(ctrl("software", 4, {}, 9), "software", 4).controle, "INCOMPLETO");
  assert.equal(grupo(ctrl("software", 4, {}, 12), "software", 4).controle, "APROVADO");
});
teste("bloco pela metade não conta", () => {
  const g = grupo([
    ...ctrl("software", 4),
    ...abertura("software", 4, "VC", "tudo-caro", 6, { C: { s1: -100 } }).slice(0, -1),
  ], "software", 4);
  assert.equal(prova(g, "tudo-caro", "V", "C").medidas[1].n, 5);
});
teste("lotes do arc: nomes únicos, ordem espelhada e cada parte <= 60 min", () => {
  for (const parte of Object.keys(PARTES)) {
    const us = unidades(parte);
    assert.equal(new Set(us.map((u) => u.nome)).size, us.length);
    assert(minutos(us) <= 60, `${parte} passou de 60 min: ${minutos(us)} min`);
  }
  assert.deepEqual(ordemDoBloco(1, "VC"), ["V1", "C1", "C2", "V2"]);
  assert.deepEqual(ordemDoBloco(2, "VC"), ["C1", "V1", "V2", "C2"]);
  assert.deepEqual(ordemDoBloco(1, "VIA"), ["V1", "I1", "A1", "A2", "I2", "V2"]);
});

console.log(`${casos.length} testes passaram`);
