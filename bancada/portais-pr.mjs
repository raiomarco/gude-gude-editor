// Uso: taskset -c 2 node bancada/portais-pr.mjs ORIGINAL OTIMIZADO
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadavg } from "node:os";
import { montarPistaDaBancada, SEMENTE } from "./pista.mjs";

const raizes = process.argv.slice(2);
assert.equal(raizes.length, 2);
const versoes = await Promise.all(raizes.map(async (raiz) => {
  const imp = (arquivo) => import(pathToFileURL(resolve(raiz, arquivo)).href);
  const [B, F, { default: RAPIER }] = await Promise.all([imp("blocos.js"), imp("fisica.js"), imp("rapier2d-compat-0.14.0.es.js")]);
  await RAPIER.init();
  return { B, F, RAPIER };
}));

function distantes(n) {
  return Array.from({ length: n }, (_, i) => {
    const x = 11000 + i * 37, y = 10000 + i * 33;
    return { bloco: 2000 + i, linha: [x, y - 70, x, y + 70], centro: [x, y], dir: [1, 0], W: 140, fundo: 40, saida: 0 };
  });
}

function travessia({ B, F, RAPIER }, caso) {
  const pista = montarPistaDaBancada(B, "portal-e-encontro");
  const origem = pista.portais[0], destino = pista.saidasDePortal[0];
  const { x = 1270, y = 0, de = x - 5, sinal = 1, caidos = [] } = caso;
  const primeiro = {
    ...origem, bloco: 100, saida: caso.semPar ? -1 : 0, centro: [x, y],
    linha: [x, y - 160, x, caso.ponta ? y : y + 160], dir: [caso.sentidoOposto ? -sinal : sinal, 0],
  };
  const segundo = { ...primeiro, bloco: 101, saida: 1, dir: [sinal, 0] };
  pista.portais = [...distantes(8), primeiro, segundo];
  pista.saidasDePortal = [{ ...destino, bloco: 102 }, { ...destino, bloco: 103, centro: [2800, 2000] }];
  const sim = F.criarSimulacao(RAPIER, pista, { quantas: 1, semente: SEMENTE, lugares: [[de, y]] });
  try {
    F.largar(sim);
    for (const id of caidos) F.derrubarBlocos(sim, new Set([id]));
    sim.anotarPortais = true;
    const b = sim.bolinhas[0];
    b.corpo.setLinvel({ x: caso.velocidade ?? sinal * 24, y: 0 }, true);
    F.passo(sim);
    return {
      azul: b.voo?.azul?.bloco, rosa: b.voo?.portal?.bloco,
      portadas: sim.portadas, assinatura: F.assinatura(sim),
      posicao: { ...b.corpo.translation() }, velocidade: { ...b.corpo.linvel() },
    };
  } finally { F.liberar(sim); }
}

for (const caso of [
  { nome: "primeiro da lista", espera: 100 },
  { nome: "direção inválida do primeiro", espera: 101, sentidoOposto: true },
  { nome: "primeiro sem par", espera: 101, semPar: true },
  { nome: "azul caiu", espera: 101, caidos: [100] },
  { nome: "rosa caiu", espera: 101, caidos: [102] },
  { nome: "ponta da linha do portal", espera: 100, ponta: true },
  { nome: "célula negativa", espera: 100, y: -30 },
  { nome: "cruzamento na borda de duas células", espera: 100, x: 1200 },
  { nome: "primeiro na ordem com avanço no sentido negativo", espera: 100, sinal: -1, de: 1275 },
  { nome: "posição sem cruzamento", espera: undefined, de: 1240 },
  ...(versoes[0].F.NARIZ_DA_DIVISAO ? [
    { nome: "fundo sem cruzar a linha, em outra célula", espera: 100, x: 1195, de: 1210, velocidade: 0 },
    { nome: "fundo com saída caída", espera: 101, x: 1195, de: 1210, velocidade: 0, caidos: [102] },
  ] : []),
]) {
  const [a, b] = versoes.map((versao) => travessia(versao, caso));
  assert.deepEqual(b, a, caso.nome);
  assert.equal(b.azul, caso.espera, caso.nome);
  console.log(JSON.stringify({ caso: caso.nome, ...b }));
}

function mediana(valores) {
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(valores.length / 2);
  return (ordenados[meio] + ordenados[Math.floor((valores.length - 1) / 2)]) / 2;
}
function medir({ B, F, RAPIER }, n) {
  const pista = montarPistaDaBancada(B, "cima1");
  pista.portais = distantes(n);
  pista.saidasDePortal = [{ bloco: 12000 }];
  const sim = F.criarSimulacao(RAPIER, pista, { quantas: 1000, semente: SEMENTE });
  try {
    sim.anotarPortais = true;
    F.largar(sim);
    for (let k = 0; k < 100; k++) F.passo(sim);
    const tempos = [];
    for (let k = 0; k < 200; k++) {
      const t = performance.now();
      F.passo(sim);
      tempos.push(performance.now() - t);
    }
    assert.equal(sim.portadas?.length ?? 0, 0);
    return { p50: mediana(tempos), assinatura: F.assinatura(sim) };
  } finally { F.liberar(sim); }
}
for (const n of [0, 10, 100]) {
  const pares = [];
  for (let i = 0; i < 3; i++) {
    const ordem = i % 2 ? [1, 0] : [0, 1], par = [];
    for (const lado of ordem) par[lado] = medir(versoes[lado], n);
    assert.equal(par[0].assinatura, par[1].assinatura);
    pares.push(par);
  }
  console.log(JSON.stringify({ portais: n, pares, medianas: [0, 1].map((i) => mediana(pares.map((p) => p[i].p50))), load: loadavg() }));
}
