import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Worker } from "node:worker_threads";
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { conferirEstado, vetorDoPasso } from "./estado-f93.mjs";
import { definicaoDaPista, SEMENTE } from "./bancada/pista.mjs";
import * as Base from "./base/fisica.js";
import * as B from "./base/blocos.js";
import RapierBase from "./base/rapier2d-compat-0.14.0.es.js";
const [raizArg, id, modo] = process.argv.slice(2);
const raiz = resolve(raizArg);
const alvo = f => pathToFileURL(join(raiz,f)).href;
const C = await import(alvo("fisica.js"));
const { default:Rapier } = await import(alvo("rapier2d-compat-0.14.0.es.js"));
await RapierBase.init();
await Rapier.init();
const especial = id === "portal-bumper-v295";
const def = especial ? JSON.parse(readFileSync(new URL("./portal-bumper-v295.json", import.meta.url))) : definicaoDaPista(B,id);
const pista = B.montarPista(structuredClone(def), {quantas:1000}).pista;
assert.deepStrictEqual((await import(alvo("blocos.js"))).montarPista(structuredClone(def), {quantas:1000}).pista.paredes, pista.paredes);
if (especial) {
  assert.equal(pista.jogo, "2.95");
  assert(pista.paredes.some(([x1, y1, x2, y2]) => Math.hypot(x2 - x1, y2 - y1) >= 900));
  assert.equal(pista.bumpers.length, 1);
  assert.equal(pista.portais.length, 1);
  // Postes distantes deixam a pista de sonda acima da guarda real do snapshot.
  for (let i = 0; i < 4096; i++) {
    pista.postes.push([12000 + 30 * (i % 64), 12000 + 30 * Math.floor(i / 64), 9]);
    pista.blocoDoPoste.push(4096);
  }
}
const alvos = pista.blocos.flatMap(b=>b.entradas.filter(Boolean).map(q=>q.p)).toReversed();
let check;
for (const alvo of alvos) {
  const lugares = Base.lugaresNoCheckpoint(pista,alvo,30,undefined);
  if (lugares.length === 30) {
    assert.deepStrictEqual(C.lugaresNoCheckpoint(pista, alvo, 30, C.prepararPista(pista)), lugares);
    check = lugares; break;
  }
}
assert(check, `${id}: não coube checkpoint`);
function esperado(opcoes) {
  const sim=Base.criarSimulacao(RapierBase,pista,opcoes);
  const largura=conferirEstado(Base,sim,[]);
  const ref={ largura, valores:new SharedArrayBuffer(301*largura*8) };
  conferirEstado(Base,sim,vetorDoPasso(ref,0));
  Base.largar(sim);
  for (let passo=1;passo<=300;passo++) {
    Base.passo(sim);
    assert.equal(conferirEstado(Base,sim,vetorDoPasso(ref,passo)),largura);
  }
  Base.liberar(sim);
  return ref;
}
const padrao = {quantas:200,semente:SEMENTE};
const grupos = [
  ["largada",padrao],
  ["checkpoint",{quantas:30,semente:SEMENTE+1,lugares:check}],
  ["ajuste",{...padrao,semente:SEMENTE+2,ajuste:{atrito:0.47,quiqueParede:0.41,quiquePoste:0.37}}],
];
const worker = modo==="worker" ? new Worker(new URL("./worker-f93.mjs",import.meta.url),{workerData:{raiz}}) : null;
let fila = [], resolver, erro, rodada=0;
worker?.on("error", e => { erro=e; resolver?.(); });
worker?.on("message", m => { fila.push(m); resolver?.(); });
async function receber(acao) {
  while (!fila.length && !erro) await new Promise(ok=>{resolver=ok;});
  resolver=null;
  if (erro) throw erro;
  const m=fila.shift();
  assert.equal(m.acao,acao,m.mensagem ?? JSON.stringify(m));
  return m;
}
let capturas=0, restauros=0, bytesMax=0;
const capturar=Rapier.World.prototype.takeSnapshot, restaurar=Rapier.World.restoreSnapshot;
Rapier.World.prototype.takeSnapshot = function () {
  capturas++;
  const b = capturar.call(this);
  bytesMax = Math.max(bytesMax,b.byteLength);
  return b;
};
Rapier.World.restoreSnapshot = function (bytes) { restauros++; return restaurar.call(this,bytes); };
const usaSnapshot = pista.paredes.length + (pista.postes?.length ?? 0) >= 4096;
const esperadoPorCaso = {largada:[1,20],checkpoint:[1,41],ajuste:[2,61]};
try {
  for (const [caso,opcoes] of grupos) {
    const referencia=esperado(opcoes);
    worker?.postMessage({acao:"f93-referencia",esperado:referencia});
    for (let r=0;r<=20;r++) {
      if (worker) {
        if (rodada === 0) worker.postMessage({acao:"preparar", pista});
        rodada++;
        worker.postMessage({acao:"criar", rodada, opcoes});
        await receber("pronto");
        worker.postMessage({acao:"largar",rodada,revisao:1,passo:0,enviados:{},marcos:false});
        await receber("acao");
        worker.postMessage({acao:"produzir",rodada,revisao:1,ate:300});
        const final=await receber("passo");
        assert.equal(final.passos,300);
        ({capturas,restauros}=final.provas);
        worker.postMessage({acao:"liberar",rodada});
      } else {
        const sim=C.criarSimulacaoDoTeste?.(Rapier,pista,opcoes) ?? C.criarSimulacao(Rapier,pista,opcoes);
        conferirEstado(C,sim,vetorDoPasso(referencia,0),true);
        C.largar(sim);
        for (let passo=1;passo<=300;passo++) {
          C.passo(sim);
          conferirEstado(C,sim,vetorDoPasso(referencia,passo),true);
        }
        C.liberar(sim);
      }
    }
    assert.deepEqual([capturas,restauros],usaSnapshot ? esperadoPorCaso[caso] : [0,0],
      `${id} ${modo} ${caso}: capturas e restauros`);
    console.log(JSON.stringify({id,modo,caso,repeticoes:20,passos:300,bolinhas:opcoes.quantas,camposPorPasso:referencia.largura,capturas,restauros,bytesMax}));
  }
} catch (e) {
  console.error(JSON.stringify({id,modo,rodada,erro:e.stack}));
  process.exitCode=1;
} finally { await worker?.terminate(); }
