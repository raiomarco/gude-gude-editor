import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const [baseDirArg = "/tmp/gude-f139-base", implDirArg = "/tmp/gude-f139-impl"] = process.argv.slice(2);
const baseDir = resolve(baseDirArg), implDir = resolve(implDirArg);
const imp = (dir, f) => import(pathToFileURL(join(dir, f)).href);

const RAPIER = (await imp(baseDir, "rapier2d-compat-0.14.0.es.js")).default;
await RAPIER.init();
const B = await imp(baseDir, "blocos.js");
const F0 = await imp(baseDir, "fisica.js");
const F1 = await imp(implDir, "fisica.js");

const pastaBancada = new URL("..", import.meta.url).pathname;
const todas = [
  "cima1", "cima2", "cima3", "cima4",
  ...readdirSync(join(pastaBancada, "pistas-estresse")).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)).sort(),
  ...readdirSync(join(pastaBancada, "pistas-teste")).filter((x) => x.endsWith(".json")).map((x) => x.slice(0, -5)).sort(),
];
const filtro = process.env.F139_PISTAS ? new Set(process.env.F139_PISTAS.split(",").filter(Boolean)) : null;
const nomes = filtro ? todas.filter((n) => filtro.has(n)) : todas;
if (!filtro) assert.equal(nomes.length, 22, `Esperava 22 pistas, achou ${nomes.length}`);
assert(nomes.length > 0, "Nenhuma pista selecionada");

function pontoDeBloco(b) {
  const c = b.caminho || [];
  if (c.length >= 2) {
    let total = 0;
    for (let i = 1; i < c.length; i++) total += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
    let falta = total / 2;
    for (let i = 1; i < c.length; i++) {
      const d = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
      if (d >= falta) {
        const f = falta / (d || 1);
        return [c[i - 1][0] + (c[i][0] - c[i - 1][0]) * f, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * f];
      }
      falta -= d;
    }
  }
  return b.caixa ? [(b.caixa.x1 + b.caixa.x2) / 2, (b.caixa.y1 + b.caixa.y2) / 2] : null;
}

function escolherCheckpoint(pista) {
  const candidatos = (pista.blocos || []).filter((b) => !B.BLOCOS[b.tipo]?.solto);
  const meio = Math.floor(candidatos.length / 2);
  for (let offset = 0; offset < candidatos.length; offset++) {
    const idx = (meio + offset) % candidatos.length;
    const pt = pontoDeBloco(candidatos[idx]);
    if (pt && F0.lugaresNoCheckpoint(pista, pt, 1000).length > 0) {
      return { etiqueta: `bloco:${candidatos[idx].id}:${candidatos[idx].tipo}`, ponto: pt };
    }
  }
  const larg = F0.lugaresDaLargada(pista, 1, SEMENTE);
  assert(larg.length > 0, "Sem ponto de checkpoint válido");
  return { etiqueta: "largada", ponto: larg[0] };
}

console.log(["pista", "checkpoint", "pedidas", "lugares", "bolinhas_criadas", "passos", "assinatura", "estado"].join("\t"));
let totalPedidas = 0, totalCriadas = 0;

for (const nome of nomes) {
  const p0 = montarPistaDaBancada(B, nome);
  const p1 = montarPistaDaBancada(B, nome);
  const cp = escolherCheckpoint(p0);
  const pedidas = 1000;
  const lugares0 = F0.lugaresNoCheckpoint(p0, cp.ponto, pedidas);
  const lugares1 = F1.lugaresNoCheckpoint(p1, cp.ponto, pedidas);
  assert.equal(lugares1.length, lugares0.length, `${nome}: quantidade divergente`);
  assert(lugares0.length <= 560, `${nome}: lugares acima de 560 (${lugares0.length})`);
  for (let i = 0; i < lugares0.length; i++) {
    assert(Object.is(lugares1[i][0], lugares0[i][0]) && Object.is(lugares1[i][1], lugares0[i][1]));
  }
  const sim0 = F0.criarSimulacao(RAPIER, p0, { quantas: pedidas, semente: SEMENTE, lugares: lugares0 });
  const sim1 = F1.criarSimulacao(RAPIER, p1, { quantas: pedidas, semente: SEMENTE, lugares: lugares1 });
  assert.equal(sim0.bolinhas.length, lugares0.length, `${nome}: bolinhas criadas != lugares`);
  assert.equal(sim1.bolinhas.length, sim0.bolinhas.length, `${nome}: bolinhas criadas divergentes`);
  assert.equal(sim0.faltaram, pedidas - sim0.bolinhas.length, `${nome}: faltaram inconsistente`);
  F0.largar(sim0);
  F1.largar(sim1);
  for (let s = 1; s <= 3600; s++) {
    F0.passo(sim0);
    F1.passo(sim1);
    if (s % 600 === 0 || s === 3600) {
      const a0 = F0.assinatura(sim0), a1 = F1.assinatura(sim1);
      assert.equal(a1, a0, `${nome} passo ${s}: ${a1} !== ${a0}`);
    }
  }
  const ass0 = F0.assinatura(sim0), ass1 = F1.assinatura(sim1);
  assert.equal(ass1, ass0);
  totalPedidas += pedidas;
  totalCriadas += sim0.bolinhas.length;
  console.log([nome, cp.etiqueta, pedidas, lugares0.length, sim0.bolinhas.length, sim0.passos, ass0, "IGUAL"].join("\t"));
  F0.liberar(sim0);
  F1.liberar(sim1);
}
console.log(["TOTAL", `${nomes.length}_pistas`, totalPedidas, totalCriadas, totalCriadas, nomes.length * 3600, "-", "OK"].join("\t"));
