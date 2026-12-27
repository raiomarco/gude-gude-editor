import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import path from "node:path";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const repoA = path.resolve(process.argv[2]);
const repoB = path.resolve(process.argv[3] || process.argv[2]);
const rodadas = Number(process.argv[4] || 3);
const passosMedidos = Number(process.argv[5] || 600);
const passosAquecimento = 360;
const pistas = (process.argv[6] || "cima1,cima2,cima3,cima4,tudo-caro").split(",");
const ns = (process.argv[7] || "200,500,1000").split(",").map(Number);

function carga() {
  return Number(readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
}

async function abrir(repo) {
  const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
  const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default;
  await RAPIER.init();
  return { RAPIER, B: await imp("blocos.js"), F: await imp("fisica.js"), repo };
}

function umaTomada(motor, pistaId, n) {
  const pista = montarPistaDaBancada(motor.B, pistaId);
  const sim = motor.F.criarSimulacao(motor.RAPIER, pista, { quantas: n, semente: SEMENTE });
  if (sim.faltaram) throw new Error(`${pistaId}: faltaram ${sim.faltaram}`);
  motor.F.largar(sim);
  for (let i = 0; i < passosAquecimento; i++) motor.F.passo(sim);
  const t0 = performance.now();
  for (let i = 0; i < passosMedidos; i++) motor.F.passo(sim);
  const ms = (performance.now() - t0) / passosMedidos;
  const assinatura = motor.F.assinatura(sim);
  motor.F.liberar(sim);
  return { ms_passo: +ms.toFixed(4), assinatura, load1: carga() };
}

const A = await abrir(repoA);
const B = repoB === repoA ? A : await abrir(repoB);
umaTomada(A, "cima1", 200);
if (B !== A) umaTomada(B, "cima1", 200);
const pares = [];

for (const pista of pistas) {
  for (const n of ns) {
    for (let rodada = 1; rodada <= rodadas; rodada++) {
      const ordem = [
        ["A1", A],
        ["B1", B],
        ["B2", B],
        ["A2", A],
      ];
      const tomadas = {};
      for (const [nome, motor] of ordem) {
        tomadas[nome] = umaTomada(motor, pista, n);
      }
      const a = (tomadas.A1.ms_passo + tomadas.A2.ms_passo) / 2;
      const b = (tomadas.B1.ms_passo + tomadas.B2.ms_passo) / 2;
      const aa = Math.abs(tomadas.A1.ms_passo - tomadas.A2.ms_passo) / ((tomadas.A1.ms_passo + tomadas.A2.ms_passo) / 2);
      const bb = Math.abs(tomadas.B1.ms_passo - tomadas.B2.ms_passo) / ((tomadas.B1.ms_passo + tomadas.B2.ms_passo) / 2);
      const linha = {
        tipo: repoA === repoB ? "aa" : "abba",
        pista,
        bolinhas: n,
        rodada,
        passos: passosMedidos,
        a_ms: +a.toFixed(4),
        b_ms: +b.toFixed(4),
        razao_b_sobre_a: +(b / a).toFixed(4),
        reducao: +(1 - b / a).toFixed(4),
        aa_rel: +aa.toFixed(4),
        bb_rel: +bb.toFixed(4),
        tomadas,
        load1: carga(),
      };
      pares.push(linha);
      console.log(JSON.stringify(linha));
    }
  }
}
