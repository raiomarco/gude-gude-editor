import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { bandeiras } from "./bandeiras.mjs";

const [raiz, alvo, modo] = process.argv.slice(2);
const carregar = (lado, arquivo) => import(pathToFileURL(join(raiz, lado, arquivo)));
const { definicaoDaPista, SEMENTE } = await carregar("bancada295", "bancada/pista.mjs");

async function preparar(lado) {
  const B = await carregar(lado, "blocos.js"), F = await carregar(lado, "fisica.js");
  const R = (await carregar(lado, "rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const motor = modo === "worker" && lado === alvo ? await carregar(lado, "motor-r6b3-fisica.mjs") : null;
  return { B, F, R, motor };
}
async function criar({ F, R, pista, motor }, lugares) {
  const opcoes = { quantas: 30, lugares, semente: SEMENTE };
  const sim = motor ? await motor.criar(pista, opcoes) : F.criarSimulacao(R, pista, opcoes);
  assert.equal(sim.faltaram, 0);
  if (motor) motor.largarSimulacao();
  else F.largar(sim);
  return sim;
}
function retrato(sim) {
  return [
    sim.passos, sim.tempo, sim.tempoDaLargada, sim.largou,
    sim.bolinhas.map(b => {
      const pos = b.corpo?.translation(), vel = b.corpo?.linvel();
      return [b.id, b.x, b.y, b.ax, b.ay, b.g, b.ag, b.viva, b.chegou, b.caiu, b.tempo, b.ccd,
        pos?.x, pos?.y, vel?.x, vel?.y, b.corpo?.rotation(), b.corpo?.angvel(),
        b.voo?.inicio, b.voo?.fim, b.voo?.portal?.bloco, b.tubo?.inicio, b.tubo?.fim,
        b.bumper, b.passoDoBumper, b.quique?.passo];
    }),
    sim.rotores.map(r => [r.angulo, r.anterior]),
    sim.caixas.map(c => c.quebrou),
    sim.bumpers.map(b => b.batida),
    sim.botoes.map(b => b.apertado),
    sim.portas.map(p => [p.inicio, p.parou, p.deslize, p.anterior]),
    sim.chegaram.map(b => [b.id, b.tempo]), sim.sairam.map(b => b.id),
    sim.quedas.length, sim.choques?.length,
  ];
}
function comparar(a, b, caminho) {
  if (Array.isArray(a)) {
    assert.equal(b?.length, a.length, caminho);
    for (let i = 0; i < a.length; i++) comparar(a[i], b[i], caminho + "/" + i);
  } else {
    assert(Object.is(a, b), caminho + " " + String(a) + " ≠ " + String(b));
  }
}

const a = await preparar("base"), b = await preparar(alvo);
for (const [nome, pontos] of Object.entries(bandeiras)) {
  for (const lado of [a, b]) {
    const analise = lado.B.montarPista(definicaoDaPista(lado.B, nome), { quantas: 30 });
    assert(analise.ok, nome);
    lado.pista = analise.pista;
  }
  for (const [i, ponto] of pontos.entries()) {
    const caso = nome + "/bandeira-" + (i + 1);
    const la = a.F.lugaresNoCheckpoint(a.pista, ponto, 30), lb = b.F.lugaresNoCheckpoint(b.pista, ponto, 30);
    assert.equal(la.length, 30, caso);
    comparar(la, lb, caso + "/posicoes-iniciais");
    const x = await criar(a, la), y = await criar(b, lb);
    try {
      comparar(retrato(x), retrato(y), caso + "/0");
      for (let passo = 1; passo <= 300; passo++) {
        a.F.passo(x);
        if (b.motor) b.motor.avancar();
        else b.F.passo(y);
        comparar(retrato(x), retrato(y), caso + "/" + passo);
      }
      console.log(JSON.stringify({ alvo, worker: !!b.motor, caso, ponto, bolinhas: 30, passos: 300, comparador: "Object.is", final: a.F.assinatura(x) }));
    } finally {
      a.F.liberar(x);
      if (b.motor) b.motor.liberarSimulacao();
      else b.F.liberar(y);
    }
  }
}
