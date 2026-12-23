// Confere a regra de arquivar e a parada cedo com dados inventados. uso: node teste-decidir.mjs
import assert from "node:assert/strict";
import { decidir } from "./decidir.mjs";
import { contas, ordemDoBloco } from "./tempo.mjs";
assert.equal(ordemDoBloco(1, "PDE").join(" "), "P1 D1 E1 E2 D2 P2"); assert.equal(ordemDoBloco(4, "PDE").join(" "), "E1 D1 P1 P2 D2 E2");
const gerar = (n, pista, v) => Array.from({ length: n }, (_, k) => ordemDoBloco(k + 1, "PDE").map((t) => { const l = t[0], j = t[1] * 0.3; return { tipo: "tomada", bracos: "PDE", chrome: "1", renderer: "x", bloco: k + 1, tomada: t, lado: l, pista, modo: "2d", largada: "inicio", motor: "placa", cpu: 4, bolinhas: 200, espera: 0, segundos: 3,
  res: { "maior intervalo desde o clique (ms)": 600 + j + (l === "P" ? v.maior : 0), "intervalo da montagem (ms)": 300 + j + (l === "P" ? v.montagem : 0), "intervalo mediano (ms)": 20 + j * (v.ruido || 1) + (v[l] || 0), "intervalo p95 (ms)": 30 + j, "física por passo depois de 3 s (ms)": null } }; })).flat();
const caso = (n, v) => { const r = decidir([...gerar(n, "tudo-caro", v), ...gerar(n, "cima4", v)]), e = (regra) => r.saida.find((s) => s.regra === regra).estado; return [e("Início 4×"), e("Quadro 4×"), e("D contra E"), r.parar].join(" | "); };
for (const [nome, n, v, quer] of [
  ["cai", 8, { maior: 400, montagem: 500 }, "PASSA | PASSA | FICAR COM E | false"],
  ["não cai, 2 blocos: ainda não para", 2, { maior: -1, montagem: -1 }, "FALTA | FALTA | FALTA | false"],
  ["não cai, 3 blocos: para", 3, { maior: -1, montagem: -1 }, "ARQUIVAR | FALTA | FALTA | true"],
  ["não cai, mas com ruído: não para", 3, { maior: -1, montagem: -1, ruido: 10 }, "FALTA | INCONCLUSIVO | FALTA | false"],
  ["a montagem cai escondida: não para", 3, { maior: -1, montagem: 500 }, "FALTA | FALTA | FALTA | false"],
  ["a montagem cai escondida: liderança", 8, { maior: -1, montagem: 500 }, "LIDERANÇA | PASSA | FICAR COM E | false"],
  ["o mediano sobe nos dois", 8, { maior: 400, montagem: 500, D: 5, E: 5 }, "PASSA | ARQUIVAR | FICAR COM E | false"],
  ["o mediano sobe só na E", 8, { maior: 400, montagem: 500, E: 5 }, "PASSA | E FORA | D SE PAGA | false"],
]) assert.equal(caso(n, v), quer, nome);
const ini = [300, 650, 1310, 1420, 1440, 1460], r = contas({ marcas: { clique: 100, montagem: 700, montada: 1300, lido: 1400, largar: 1405, largou: 1406 }, inicios: ini, quadros: ini.slice(2).map((t) => [t, t, 1, 2, 5]), fatias: [[1425, 3]], folgas: [[1424, 8]], longas: [], confirmadas: 7 });
assert.equal(r["intervalo da montagem (ms)"], 660); assert.equal(r["maior intervalo na corrida (ms)"], 20); assert.equal(r["física por passo (ms)"], 2);
console.log("regra e contas: OK");
