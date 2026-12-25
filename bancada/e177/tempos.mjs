// Tempos em Node só para dimensionamento da E177 (a medida que decide é da liderança, no Chrome).
// 1. Tempo de criarMundo (síncrono vs adiado) e de completarCelulas() inteira.
// 2. Custo por passo (1.200 passos: até 3 s e de 3 a 20 s) com grade cheia, meia e vazia (com e sem confirmação sob demanda) + A/A.
// uso: node tempos.mjs <T> <saida-json>
import os from "node:os";
import { writeFileSync as gravar } from "node:fs";
import { pathToFileURL } from "node:url";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const [T, outJson] = process.argv.slice(2);
const imp = (d, f) => import(pathToFileURL(`${T}/${d}/${f}`).href);
const [FM, FE1, B, { default: R }, { montarPistaDaBancada }] = await Promise.all([
  imp("M", "fisica.js"), imp("E1", "fisica.js"), imp("M", "blocos.js"), imp("M", "rapier2d-compat-0.14.0.es.js"), imp("ref", "bancada/pista.mjs")
]);
await R.init();

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const r3 = (x) => +x.toFixed(3);
const r1 = (x) => +x.toFixed(1);

// Parte 1: tempo de montagem e preenchimento (5 tomadas por pista)
const montagem = [];
for (const pista of ["tudo-caro", "cima4", "longa", "roletas", "diagonal-602", "cima1"]) {
  const syncs = [], adiados = [], encher = [], rapier = [];
  let linhasTotal = 0, celulasTotal = 0, blocosTotal = 0;
  for (let t = 0; t < 5; t++) {
    const p1 = montarPistaDaBancada(B, pista);
    let t0 = performance.now();
    const s1 = FM.criarMundo(R, p1, { adiarCelulas: false });
    syncs.push(performance.now() - t0);
    celulasTotal = s1.celulas.valores.length;
    blocosTotal = s1.celulas.blocos.size;

    t0 = performance.now();
    const s1b = FM.criarMundo(R, p1, { adiarCelulas: false });
    rapier.push(performance.now() - t0);
    FM.liberar(s1); FM.liberar(s1b);

    const p2 = montarPistaDaBancada(B, pista);
    t0 = performance.now();
    const s2 = FM.criarMundo(R, p2, { adiarCelulas: true });
    adiados.push(performance.now() - t0);

    let linhas = 0;
    t0 = performance.now();
    s2.completarCelulas(() => { linhas++; return false; });
    encher.push(performance.now() - t0);
    linhasTotal = linhas;
    FM.liberar(s2);
  }
  montagem.push({
    pista,
    blocos: blocosTotal,
    celulas: celulasTotal,
    linhasDeCelulas: linhasTotal,
    criarSyncMs: r1(med(syncs)),
    criarAdiadoMs: r1(med(adiados)),
    encherInteiraMs: r1(med(encher)),
    rapierReusoMs: r1(med(rapier)),
    usPorLinha: r1((med(encher) * 1000) / Math.max(1, linhasTotal)),
  });
}

// Parte 2: custo do passo (cheia, meia, vazia-M, vazia-sem-conf, meia-sem-conf, cheia2 A/A)
const CHECKPOINT = { "tudo-caro": [9450.716, -5620], cima4: [-1969.207, 15490.766] };
const linhasPorPista = Object.fromEntries(montagem.map((m) => [m.pista, m.linhasDeCelulas]));
const passos = [];

const configs = [
  ["tudo-caro", 1000, 5],
  ["cima4", 1000, 5],
  ["tudo-caro", 200, 5],
  ["cima4", 200, 5],
  ["tudo-caro", 30, 5],
  ["cima4", 30, 5],
];

const nomes = ["cheia", "meia-M", "vazia-M", "meia-E1", "vazia-E1", "cheia2"];
for (const [pista, quantas, tomadas] of configs) {
  const metade = Math.floor(linhasPorPista[pista] / 2);
  const corte = 180, total = 1200;
  const leituras = [];
  for (let tom = 0; tom < tomadas; tom++) {
    const mk = (mod, adiar, preencherMetade) => {
      const p = montarPistaDaBancada(B, pista);
      const lugares = quantas === 30 ? mod.lugaresNoCheckpoint(p, CHECKPOINT[pista], 30) : null;
      const sim = mod.criarSimulacao(R, p, { quantas, semente: 123456789, lugares, adiarCelulas: adiar });
      if (preencherMetade && sim.completarCelulas) {
        let f = metade;
        sim.completarCelulas(() => --f <= 0);
      }
      mod.largar(sim);
      return { mod, sim };
    };
    const arms = [
      mk(FM, false, false),
      mk(FM, true, true),
      mk(FM, true, false),
      mk(FE1, true, true),
      mk(FE1, true, false),
      mk(FM, false, false),
    ];
    const soma = arms.map(() => [0, 0]);
    for (let k = 0; k < total; k++) {
      for (let i = 0; i < arms.length; i++) {
        const j = (i + k + tom) % arms.length;
        const t0 = performance.now();
        arms[j].mod.passo(arms[j].sim);
        soma[j][k < corte ? 0 : 1] += performance.now() - t0;
      }
    }
    const sigs = arms.map((a) => a.mod.assinatura(a.sim));
    if (new Set(sigs).size !== 1) throw new Error(`FÍSICA DIFERENTE em ${pista}/${quantas}: ${sigs.join(" ")}`);
    const confVazia = arms[2].sim.celulas.feitas.reduce((a, b) => a + b, 0);
    const confMeia = arms[1].sim.celulas.feitas.reduce((a, b) => a + b, 0);
    leituras.push({
      ate3: Object.fromEntries(nomes.map((n, i) => [n, soma[i][0] / corte])),
      depois: Object.fromEntries(nomes.map((n, i) => [n, soma[i][1] / (total - corte)])),
      totalMs: Object.fromEntries(nomes.map((n, i) => [n, soma[i][0] + soma[i][1]])),
      confVazia, confMeia, assinatura: sigs[0],
    });
    for (const a of arms) a.mod.liberar(a.sim);
  }
  const agg = (campo) => Object.fromEntries(nomes.map((n) => [n, r3(med(leituras.map((l) => l[campo][n])))]));
  passos.push({
    pista, quantas, tomadas,
    assinatura: leituras[0].assinatura,
    confirmadasVaziaM: leituras[0].confVazia,
    confirmadasMeiaM: leituras[0].confMeia,
    ate3Ms: agg("ate3"),
    depoisMs: agg("depois"),
    total1200Ms: Object.fromEntries(nomes.map((n) => [n, r1(med(leituras.map((l) => l.totalMs[n])))])),
  });
}

const saida = { data: new Date().toISOString(), node: process.version, cpu: os.cpus()[0]?.model, montagem, passos };
gravar(outJson, JSON.stringify(saida, null, 2));
console.log(JSON.stringify(saida, null, 2));
