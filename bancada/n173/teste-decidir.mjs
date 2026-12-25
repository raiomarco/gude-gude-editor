// Testa a regra com dados inventados, sem navegador (1 s). uso: node teste-decidir.mjs
import assert from "node:assert/strict";
import { decidir, minimo } from "./decidir.mjs";
import { LOTES, unidades } from "./lotes.mjs";
import { DE, ordemDoBloco } from "./roletas/tempo.mjs";
let semente = 7; const acaso = () => { semente = (semente * 48271) % 2147483647; return semente / 2147483647 - 0.5; };
// ms = quanto cada versão soma à base; torto = [bloco, posição] com assinatura diferente
function corrida(bracos, pista, cpu, blocos, ms, { torto, passos = 480, ruido = 0.6 } = {}) {
  const l = []; for (let b = 1; b <= blocos; b++) for (const [i, tomada] of ordemDoBloco(b, bracos).entries()) {
    const lado = tomada[0], passo = 20 + (ms[lado] || 0) + ruido * acaso(), n = Math.round(passos * 20 / passo), assinaturas = Array.from({ length: Math.floor(n / 60) }, (_, k) => pista + k); if (torto?.[0] === b && torto[1] === i) assinaturas[2] = "outra";
    // (antes de DE, um custo absurdo que só existe nas tomadas rápidas: não pode entrar na conta)
    l.push({ tipo: "tomada", lote: "roletas", bracos, pista, cpu, bloco: b, tomada, lado, assinaturas, passosMs: Array.from({ length: n }, (_, k) => (k < DE ? 500 * Math.abs(acaso()) : passo)), res: { "passos por quadro": n / 300, "intervalo mediano (ms)": 70 + acaso(), "intervalo P95 (ms)": 90 + acaso(), "passos andados": n } });
  } return l;
}
const giro = (bracos, blocos, ms) => { const l = []; for (let b = 1; b <= blocos; b++) for (const tomada of ordemDoBloco(b, bracos)) { const v = 300 + (ms[tomada[0]] || 0) + 6 * acaso(); l.push({ tipo: "tomada", lote: "giro", bracos, pista: "tudo-caro", cpu: 4, bloco: b, tomada, lado: tomada[0], res: { "girar no ponto 1, mediana das vezes (ms)": v, "girar no ponto 1, 1ª vez (ms)": v + 40 * acaso(), "girar no ponto 1, só reanalisar (ms)": v - 80 } }); } return l; };
const controle = (ms = {}, blocos = 6) => corrida("BIA", "tudo-caro", 4, blocos, { A: 2, ...ms }), grupo = (l, i = 0) => decidir(l)[i], prova = (g, pista) => g.provas.find((p) => p.pista === pista), casos = [];
const teste = (nome, f) => { f(); casos.push(nome); };
teste("k(n)", () => assert.deepEqual([5, 6, 8, 12].map(minimo), [5, 6, 7, 10]));
teste("ganho e física", () => { const g = grupo([...controle(), ...corrida("BN", "tudo-caro", 4, 6, { N: -3 })]), p = prova(g, "tudo-caro"); assert.equal(g.controle, "APROVADO"); assert.equal(p.medidas[0].estado, "GANHO"); assert(Math.abs(p.medidas[0].dif + 3) < 0.6); assert(p.fisica.ok); });
teste("piora", () => assert.equal(prova(grupo([...controle(), ...corrida("BN", "roletas", 4, 6, { N: 3 })]), "roletas").medidas[0].estado, "PIORA"));
teste("igual", () => assert.equal(prova(grupo([...controle(), ...corrida("BN", "cima4", 4, 6, {})]), "cima4").medidas[0].estado, "DENTRO DO RUÍDO"));
teste("incompleto", () => assert.equal(prova(grupo([...controle(), ...corrida("BN", "roletas", 4, 5, { N: -3 })]), "roletas").medidas[0].estado, "INCOMPLETO"));
teste("sem controle não vale", () => assert.match(prova(grupo(corrida("BN", "roletas", 4, 6, { N: -3 })), "roletas").medidas[0].notas.join(), /ainda não vale/));
teste("controle cego anula", () => { const g = grupo([...controle({ A: 0 }), ...corrida("BN", "roletas", 4, 6, { N: -3 })]); assert.match(g.controle, /não acusou/); assert.match(prova(g, "roletas").medidas[0].estado, /cego/); });
teste("igual que difere anula", () => { const g = grupo([...controle({ I: -3 }), ...corrida("BN", "roletas", 4, 6, { N: -3 })]); assert.match(g.controle, /igual contra igual/); assert.match(prova(g, "roletas").medidas[0].estado, /SEM VALIDADE/); });
teste("controle repetido pede 12", () => { assert.equal(grupo(controle({}, 9)).controle, "INCOMPLETO"); assert.equal(grupo(controle({}, 12)).controle, "APROVADO"); });
teste("física diferente anula", () => assert.match(prova(grupo([...controle(), ...corrida("BN", "roletas", 4, 6, { N: -3 }, { torto: [3, 1] })]), "roletas").medidas[0].estado, /física diferente/));
teste("bloco curto deixa o controle incompleto, e não reprovado", () => { const l = controle(); for (const x of l) if (x.bloco === 2) x.passosMs.length = DE + 10; assert.equal(grupo(l).controle, "INCOMPLETO"); });
teste("sem poder", () => assert.match(prova(grupo([...controle(), ...corrida("BN", "roletas", 4, 6, {})]), "roletas").medidas[2].notas.join(), /sem poder/));
teste("bloco pela metade não conta", () => assert.equal(prova(grupo([...controle(), ...corrida("BN", "roletas", 4, 6, { N: -3 }).slice(0, -1)]), "roletas").medidas[0].n, 5));
teste("giro", () => { const g = grupo([...giro("PIA", 6, { A: 17 }), ...giro("VPC", 8, { V: 90, C: 17 })], 2); assert.equal(g.controle, "APROVADO"); assert.deepEqual(g.provas.map((p) => p.medidas[0].estado), ["PIORA", "GANHO"]); });
teste("unidades: nomes únicos, espelhadas e na conta", () => { const us = Object.keys(LOTES).flatMap((l) => unidades(l)); assert.equal(new Set(us.map((u) => u.nome)).size, us.length); assert.deepEqual([...unidades("parte1"), ...unidades("parte2")].map((u) => u.nome).sort(), us.map((u) => u.nome).sort()); for (const b of ["BN", "BIA", "VPC", "PIA"]) for (let n = 1; n < 9; n++) { const o = ordemDoBloco(n, b).map((t) => t[0]); assert.deepEqual(o, o.toReversed()); assert.equal(new Set(o).size, b.length); } });
console.log(`${casos.length} testes passaram: ${casos.join("; ")}`);
