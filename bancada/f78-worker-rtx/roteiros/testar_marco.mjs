import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";

// Extrair módulos de origin/otimizado-2.9 para pasta temporária e importar de lá
const pastaApp = process.argv[2];
const pastaBancada = process.argv[3];

const R = (await import(`${pastaApp}/rapier2d-compat-0.14.0.es.js`)).default;
await R.init();
const F = await import(`${pastaApp}/fisica.js`);
const B = await import(`${pastaApp}/blocos.js`);
const Q = await import(`${pastaBancada}/bancada/queda/queda-export.mjs`);
const A = await import(`${pastaBancada}/bancada/queda/agendador.mjs`);

function salvarMarco(sim, enviados) {
  const fila = sim.celulasPorRefazer;
  return {
    passos: sim.passos, tempo: sim.tempo, largou: sim.largou, tempoDaLargada: sim.tempoDaLargada,
    totalDeChoques: sim.totalDeChoques, faltaApertar: sim.faltaApertar, pecasPertoProntas: sim.pecasPertoProntas,
    mundo: sim.mundo.takeSnapshot(),
    porteira: sim.porteira ? sim.porteira.handle : null,
    pecasEstado: Uint8Array.from(sim.pecas, (p) => (p.ligada ? 1 : 0) | (p.caida ? 2 : 0)),
    pecasCol: Float64Array.from(sim.pecas, (p) => p.colisor.handle),
    bolinhas: sim.bolinhas.map((b) => ({
      ...b, corpo: b.corpo ? b.corpo.handle : null, colisor: b.colisor.handle,
      chegada: b.chegada && { ...b.chegada }, quique: b.quique && { ...b.quique },
      tubo: b.tubo && { ...b.tubo },
      voo: b.voo && { ...b.voo, livre: b.voo.livre && { ...b.voo.livre } },
    })),
    bumpers: Float64Array.from(sim.bumpers, (u) => u.batida),
    caixas: sim.caixas.map((c) => ({ quebrou: c.quebrou, quem: c.quem, colisor: c.colisor ? c.colisor.handle : null })),
    pedacos: sim.pedacos.map((p) => ({ ...p, corpo: p.corpo ? p.corpo.handle : null, colisor: p.corpo ? p.colisor.handle : null })),
    rotores: sim.rotores.map((r) => ({ corpo: r.corpo.handle, angulo: r.angulo, anterior: r.anterior })),
    botoes: sim.botoes.map((u) => u.apertado),
    portas: sim.portas.map((p) => ({ corpo: p.corpo.handle, inicio: p.inicio, parou: p.parou, deslize: p.deslize, anterior: p.anterior })),
    celulas: fila ? { fila: fila.slice(), feitas: sim.celulasFeitas || 0, valores: sim.celulas.valores.slice() } : null,
    listas: ["chegaram", "sairam", "quedas", "mortes", "saltos", "toquesNoPino", "portadas", "batidas"]
      .map((k) => [k, sim[k] ? sim[k].length : -1]),
    choques: sim.choques ? sim.choques.slice() : sim.choques,
    enviados: { ...enviados },
  };
}

function restaurarMarco(sim, enviados, m) {
  sim.mundo.free();
  const mundo = sim.mundo = sim.RAPIER.World.restoreSnapshot(m.mundo);
  sim.passos = m.passos; sim.tempo = m.tempo; sim.largou = m.largou; sim.tempoDaLargada = m.tempoDaLargada;
  sim.totalDeChoques = m.totalDeChoques;
  if (m.faltaApertar === undefined) delete sim.faltaApertar; else sim.faltaApertar = m.faltaApertar;
  if (m.pecasPertoProntas === undefined) delete sim.pecasPertoProntas; else sim.pecasPertoProntas = m.pecasPertoProntas;
  sim.porteira = m.porteira !== null ? mundo.getCollider(m.porteira) : null;
  for (let i = 0; i < sim.pecas.length; i++) {
    const p = sim.pecas[i], est = m.pecasEstado[i];
    p.colisor = mundo.getCollider(m.pecasCol[i]);
    p.ligada = (est & 1) !== 0;
    if (est & 2) p.caida = true; else delete p.caida;
  }
  for (let i = 0; i < sim.bolinhas.length; i++) {
    const alvo = sim.bolinhas[i], orig = m.bolinhas[i];
    const colAntigo = alvo.colisor;
    for (const k of Object.keys(alvo)) if (!(k in orig)) delete alvo[k];
    Object.assign(alvo, orig);
    alvo.corpo = orig.corpo !== null ? mundo.getRigidBody(orig.corpo) : null;
    alvo.colisor = orig.corpo !== null ? mundo.getCollider(orig.colisor) : colAntigo;
    if (orig.chegada) alvo.chegada = { ...orig.chegada };
    if (orig.quique) alvo.quique = { ...orig.quique };
    if (orig.tubo) alvo.tubo = { ...orig.tubo };
    if (orig.voo) alvo.voo = { ...orig.voo, livre: orig.voo.livre && { ...orig.voo.livre } };
  }
  for (let i = 0; i < sim.bumpers.length; i++) sim.bumpers[i].batida = m.bumpers[i];
  for (let i = 0; i < sim.caixas.length; i++) {
    const c = sim.caixas[i], mc = m.caixas[i];
    c.quebrou = mc.quebrou;
    if (mc.quem === undefined) delete c.quem; else c.quem = mc.quem;
    c.colisor = mc.colisor !== null ? mundo.getCollider(mc.colisor) : null;
  }
  sim.pedacos = m.pedacos.map((p) => ({
    ...p,
    corpo: p.corpo !== null ? mundo.getRigidBody(p.corpo) : null,
    colisor: p.colisor !== null ? mundo.getCollider(p.colisor) : null,
  }));
  for (let i = 0; i < sim.rotores.length; i++) {
    const r = sim.rotores[i], mr = m.rotores[i];
    r.corpo = mundo.getRigidBody(mr.corpo); r.angulo = mr.angulo; r.anterior = mr.anterior;
  }
  for (let i = 0; i < sim.botoes.length; i++) sim.botoes[i].apertado = m.botoes[i];
  for (let i = 0; i < sim.portas.length; i++) {
    const p = sim.portas[i], mp = m.portas[i];
    p.corpo = mundo.getRigidBody(mp.corpo);
    p.inicio = mp.inicio;
    if (mp.parou === undefined) delete p.parou; else p.parou = mp.parou;
    p.deslize = mp.deslize; p.anterior = mp.anterior;
  }
  if (m.celulas) {
    sim.celulasPorRefazer = m.celulas.fila.slice();
    sim.celulasFeitas = m.celulas.feitas;
    sim.celulas.valores.set(m.celulas.valores);
  } else {
    sim.celulasPorRefazer = null;
    sim.celulasFeitas = 0;
  }
  for (const [k, len] of m.listas) {
    if (len < 0) delete sim[k];
    else if (sim[k]) sim[k].length = len;
  }
  if (m.choques === undefined) delete sim.choques; else sim.choques = m.choques.slice();
  sim.posicoesDoPasso = -1;
  sim.pertoDaBoca?.clear();
  Object.assign(enviados, m.enviados);
}

// Teste 1: Tudo Caro com 1000 bolinhas espalhadas e 6 cortes, forçando +8 passos de especulação antes de cada corte!
const defTc = JSON.parse(readFileSync(`${pastaBancada}/bancada/pistas-estresse/tudo-caro.json`, "utf8"));
const analiseTc = B.montarPista(defTc, { quantas: 1000 });
const lugaresTc = Q.lugaresEspalhados(F, analiseTc.pista, 1000);
const cortesTc = A.agendar(analiseTc, B, F.PASSO).cortes.slice(0, 6).map(({ id }, i) => ({ id, passo: 12 + i * 24 }));

const simLimpa = F.criarSimulacao(R, analiseTc.pista, { quantas: 1000, lugares: lugaresTc, semente: 123456789 });
const simMarco = F.criarSimulacao(R, analiseTc.pista, { quantas: 1000, lugares: lugaresTc, semente: 123456789 });
const envLimpo = { chegaram: 0, sairam: 0, quedas: 0, mortes: 0, saltos: 0, toquesNoPino: 0 };
const envMarco = { chegaram: 0, sairam: 0, quedas: 0, mortes: 0, saltos: 0, toquesNoPino: 0 };

F.largar(simLimpa);
F.largar(simMarco);
let marcos = [salvarMarco(simMarco, envMarco)];
const temposSalvar = [], temposRestaurar = [];

for (let alvo = 1; alvo <= 180; alvo++) {
  F.passo(simLimpa);

  // Avançar simMarco normalmente mantendo anel de 3 marcos a cada 4 passos
  if (simMarco.passos - marcos.at(-1).passos >= 4) {
    const t0 = performance.now();
    marcos.push(salvarMarco(simMarco, envMarco));
    temposSalvar.push(performance.now() - t0);
    if (marcos.length > 3) marcos.shift();
  }
  F.passo(simMarco);
  assert.equal(F.assinatura(simMarco), F.assinatura(simLimpa), `Passo ${alvo} antes do corte`);

  const corte = cortesTc.find(c => c.passo === alvo);
  if (corte) {
    // Simular que o Worker especulou +8 passos além do corte!
    for (let k = 0; k < 8; k++) {
      if (simMarco.passos - marcos.at(-1).passos >= 4) {
        const t0 = performance.now();
        marcos.push(salvarMarco(simMarco, envMarco));
        temposSalvar.push(performance.now() - t0);
        if (marcos.length > 3) marcos.shift();
      }
      F.passo(simMarco);
    }
    // Agora chegou o corte em `alvo`! Escolher o marco mais recente <= alvo
    const escolhido = [...marcos].reverse().find(m => m.passos <= alvo);
    assert(escolhido, `Sem marco <= ${alvo}`);
    const tR0 = performance.now();
    restaurarMarco(simMarco, envMarco, escolhido);
    const tR1 = performance.now();
    let replay = 0;
    while (simMarco.passos < alvo) { F.passo(simMarco); replay++; }
    const tR2 = performance.now();
    temposRestaurar.push({ alvo, marcoPasso: escolhido.passos, replay, restoreMs: +(tR1 - tR0).toFixed(2), replayMs: +(tR2 - tR1).toFixed(2) });

    assert.equal(F.assinatura(simMarco), F.assinatura(simLimpa), `Assinatura após recuar ao passo ${alvo}`);
    F.derrubarBlocos(simLimpa, new Set([corte.id]));
    F.derrubarBlocos(simMarco, new Set([corte.id]));
    marcos = [salvarMarco(simMarco, envMarco)];
    assert.equal(F.assinatura(simMarco), F.assinatura(simLimpa), `Assinatura após cortar no passo ${alvo}`);
  }
}

// Teste 2: Todas as pistas de teste especiais (botão e porta, caixas e bumpers, portal e encontro, funil com pinos, canhões cruzados, apocalipse) com especulação +8 e restore a cada 25 passos!
for (const arq of ["botao-e-porta.json", "bumper-e-caixa.json", "portal-e-encontro.json", "funil-com-pinos.json", "canhoes-cruzados.json", "apocalipse.json", "pecas-v25.json"]) {
  const def = JSON.parse(readFileSync(`${pastaBancada}/bancada/pistas-teste/${arq}`, "utf8"));
  const an = B.montarPista(def, { quantas: 200 });
  if (!an.ok) continue;
  const s1 = F.criarSimulacao(R, an.pista, { quantas: 200, semente: 42 });
  const s2 = F.criarSimulacao(R, an.pista, { quantas: 200, semente: 42 });
  const e2 = { chegaram: 0, sairam: 0, quedas: 0, mortes: 0, saltos: 0, toquesNoPino: 0 };
  F.largar(s1); F.largar(s2);
  let ms = [salvarMarco(s2, e2)];
  for (let p = 1; p <= 240; p++) {
    F.passo(s1);
    if (s2.passos - ms.at(-1).passos >= 4) {
      ms.push(salvarMarco(s2, e2));
      if (ms.length > 3) ms.shift();
    }
    F.passo(s2);
    if (p % 23 === 0) {
      for (let k = 0; k < 8; k++) {
        if (s2.passos - ms.at(-1).passos >= 4) { ms.push(salvarMarco(s2, e2)); if (ms.length > 3) ms.shift(); }
        F.passo(s2);
      }
      const esc = [...ms].reverse().find(m => m.passos <= p);
      restaurarMarco(s2, e2, esc);
      while (s2.passos < p) F.passo(s2);
      ms = [salvarMarco(s2, e2)];
    }
    assert.equal(F.assinatura(s2), F.assinatura(s1), `${arq} passo ${p}`);
  }
  console.log(`OK 100% bit-a-bit: ${arq} -> assinatura=${F.assinatura(s2)}`);
  F.liberar(s1); F.liberar(s2);
}

console.log("OK 100% bit-a-bit: tudo-caro 1000 bolinhas + 6 cortes -> assinatura=", F.assinatura(simMarco));
console.log("salvarMarco ms (mediana / max):", temposSalvar.sort((a,b)=>a-b)[temposSalvar.length>>1]?.toFixed(2), Math.max(...temposSalvar).toFixed(2), "bytes mundo:", marcos[0].mundo.byteLength);
console.log("restaurarMarco nos 6 cortes:", temposRestaurar);
F.liberar(simLimpa); F.liberar(simMarco);
