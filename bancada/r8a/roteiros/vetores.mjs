// Reusa a pista e o controlador da R7a, observando a referência recebida antes
// de copiar x e y. A prova anterior estrita continua no conferidor.
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const [dir, bancada] = isMainThread ? process.argv.slice(2) : workerData;
const carregar = (base, nome) => import(pathToFileURL(base + "/" + nome));
const { montarPistaDaBancada } = await carregar(bancada,"pista.mjs");
const { sondaArena } = await carregar(bancada,"casos-v296.mjs");
const variantes = ["v296","v297","antigo","r7a","corrigida"];
const linhas = [];
for (const id of variantes) {
  const base = dir + "/" + id;
  const F = await carregar(base,"fisica.js");
  const R = (await carregar(base,"rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const B = await carregar(base,"blocos.js");
  for (const salto of [true,false]) for (const ccd of [true,false]) {
    F.SALTO_DA_PAREDE.ligado = salto;
    F.CCD_SO_NAS_RAPIDAS.ligado = ccd;
    const p = montarPistaDaBancada(B,"arena-batalha");
    const sonda = sondaArena("arena-batalha",p,F);
    const sim = F.criarSimulacao(R,p,{quantas:2,lugares:sonda.lugares,semente:123456789});
    F.largar(sim);
    sonda.preparar(sim);
    const refs = [], {empurrar} = sim.batalha;
    sim.batalha.empurrar = (b,v) => {
      const {x,y}=v;
      refs.push({v,x,y});
      empurrar(b,{x,y});
    };
    for (let i=0;i<60;i++) F.passo(sim);
    const objetos = new Set(refs.map(r=>r.v)).size;
    const alterados = refs.filter(({v,x,y})=>v.x!==x || v.y!==y).length;
    assert.equal(refs.length,120);
    assert.equal(objetos,id==="v297" ? 1 : 120);
    assert.equal(alterados,id==="v297" ? 120 : 0);
    linhas.push({id,salto,ccd,objetos,alterados,assinatura:F.assinatura(sim)});
    F.liberar(sim);
  }
}
if (isMainThread) {
  const dados = await new Promise((resolve,reject)=>{
    const w = new Worker(new URL(import.meta.url),{workerData:[dir,bancada]});
    w.once("message",resolve);
    w.once("error",reject);
  });
  assert.deepEqual(linhas,dados);
  for (const linha of linhas) console.log(JSON.stringify({...linha,workerNodeIgual:true}));
} else parentPort.postMessage(linhas);
