// F143b: o da F143, mais a contagem das células confirmadas sob demanda. Intermediário entre o conferidor e a física. F143_MODO:
//   cheia   grade síncrona (controle)
//   nula    sim.celulas = null
//   nunca   grade exposta e nunca preenchida, nem na queda: na D, só a confirmação sob demanda escreve nela
//   sorteio fatias de tamanho aleatório (F143_SEMENTE) entre os passos
const modo = process.env.F143_MODO, sementeBase = Number(process.env.F143_SEMENTE || 0);
const R = await import(modo === "nunca" ? "./real-nunca.js" : "./real.js");
export const { AJUSTE_PADRAO, ATRITO_DE_LADO, BEIRADA, BOTAO_TOQUE, BUMPER, CAIXA, CCD_SO_NAS_RAPIDAS, CHOQUE_NO_AR, DESLIGAR_PECAS_LONGE, DURACAO_DO_QUIQUE, ELEVACAO_DO_CANHAO, ESCALA, ESCORREGAR_NO_PINO, ESPESSURA, FOLGA_DA_LARGADA, FUNIL_3D, FUNIL_POCO, GARGALO, NARIZ_DA_DIVISAO, PAREDE_EM_PEDACOS, PASSO, PAS_RAPIDAS, PORTA_ANDA, RAIO, RAMPA, ROLETA_PUXA_PARA_A_SAIDA, SALTO_DA_PAREDE, TRILHO, alturaDoQuique, alturaNoAr, assinatura, blocoEmbaixo, cabemNaLargada, colocarBolinhas, direcaoNoPonto, direcoesDaPista, eliminar, emCimaDoPiso, gradeDaLargada, lugaresDaLargada, lugaresNoCheckpoint, mudarAjuste, sorteador, turboEmbaixo } = R;

import fs from "node:fs";
export const contas = { sims: 0, passos: 0, passosVazia: 0, passosParcial: 0, passosCheia: 0, fatias: 0, linhas: 0, quedasParcial: 0, confirmadas: 0 };
let n = 0, h = 0;
const sorte = () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const adiar = modo === "nunca" || modo === "sorteio";
function preparar(sim) {
  contas.sims++;
  if (modo === "nula") sim.celulas = null;
  if (modo === "sorteio") {
    h = Math.imul(sementeBase * 1000 + ++n, 0x9e3779b1) >>> 0;
    // chance de fatia por passo e tamanho da fatia: de 1 linha por vez a centenas
    sim.f143 = { chance: 10 ** (-2.5 * sorte()), linhas: Math.ceil(10 ** (2.7 * sorte())), feitas: 0 };
    if (sorte() < 0.5) fatia(sim);
  }
  return sim;
}
function fatia(sim) {
  if (!sim.completarCelulas) return;
  let falta = 1 + Math.floor(sorte() * sim.f143.linhas);
  contas.fatias++; sim.f143.feitas++;
  sim.completarCelulas(() => { contas.linhas++; return --falta <= 0; });
}
export const criarMundo = (r, p, o = {}) => preparar(R.criarMundo(r, p, { ...o, adiarCelulas: adiar }));
export const criarSimulacao = (r, p, o = {}) => preparar(R.criarSimulacao(r, p, { ...o, adiarCelulas: adiar }));
export function largar(sim) { if (modo === "sorteio" && sorte() < 0.5) fatia(sim); return R.largar(sim); }
export function passo(sim) {
  if (sim.f143 && sorte() < sim.f143.chance) fatia(sim);
  contas.passos++;
  if (!adiar || !sim.completarCelulas) contas.passosCheia++; else if (sim.f143?.feitas) contas.passosParcial++; else contas.passosVazia++;
  return R.passo(sim);
}
// (feitas some quando a grade enche: a conta só vale para quem nunca encheu)
export function liberar(sim) { const f = sim.celulas?.feitas; if (f) for (let i = 0; i < f.length; i++) contas.confirmadas += f[i]; return R.liberar(sim); }
export function derrubarBlocos(sim, ids) { if (sim.completarCelulas) contas.quedasParcial++; return R.derrubarBlocos(sim, ids); }
if (process.env.F143_CONTAS) process.on("exit", () => fs.writeFileSync(process.env.F143_CONTAS, JSON.stringify(contas)));
