import { Worker, workerData, isMainThread, parentPort } from "node:worker_threads";
import assert from "node:assert/strict";
const [t, bancada] = process.argv.slice(2);
const {analisarPistaDaBancada} = await import(bancada + "/pista.mjs");
const B = await import(t + "/base/blocos.js");
if (isMainThread) for (const id of ["base","7","8","9","89","897"]) {
  const F = await import(t + "/" + id + "/fisica.js");
  const R = (await import(t + "/" + id + "/rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const p = analisarPistaDaBancada(B, "arena-turbo").pista;
  const abrir = () => F.criarSimulacao(R, p, {quantas:1, lugares:[[1860,0]], semente:123456789});
  const a = abrir();
  p.tamanhoDaBolinha = 2;
  const b = abrir();
  assert.equal(a.batalha,null);
  assert.equal(b.batalha,null);
  const sob = sim => F.turboEmbaixo(sim, sim.bolinhas[0])?.bloco;
  F.derrubarBlocos(a,new Set([6]));
  const c = abrir();
  const turbos = [a,b,c].map(sob);
  assert.deepEqual(turbos,[7,6,6]);
  const raios = [a,b,c].map(sim => +(sim.bolinhas[0].colisor.radius()*F.ESCALA).toFixed(5));
  assert.deepEqual(raios,[10.5,21,21]);
  let empurrar = 0, depois = 0;
  a.batalha = { empurrar(){ empurrar++; }, depois(){ depois++; } };
  F.passo(a);
  assert.deepEqual([empurrar,depois],[1,0]);
  F.largar(a);
  F.passo(a);
  assert.deepEqual([empurrar,depois],[2,1]);
  for (const sim of [a,b,c]) F.liberar(sim);
  const sem = F.criarSimulacao(R, analisarPistaDaBancada(B,"arena-tamanho").pista, {quantas:1, lugares:[[1800,0]]});
  assert.equal(sem.gradeDosTurbos,null);
  assert.throws(()=>F.turboEmbaixo(sem,sem.bolinhas[0]),TypeError);
  F.liberar(sem);
  console.log(JSON.stringify({id, turbos, raios, empurrar, depois, semGrade:"TypeError"}));
}

// Guarda as referências até o fim de 60 passos, além de depois().
async function reter(id, p, salto, ccd, original) {
  const F = await import(t + "/" + id + "/fisica.js");
  const R = (await import(t + "/" + (original ? 'base' : id) + "/rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  F.SALTO_DA_PAREDE.ligado = salto;
  F.CCD_SO_NAS_RAPIDAS.ligado = ccd;
  const sim = F.criarSimulacao(R,p,{quantas:2,lugares:[[1710,-28],[1710,28]],semente:123456789});
  const recebidos=[], valores=[], passos=[];
  try {
    sim.batalha = {
      empurrar(b,v) {
        const {x,y}=b.corpo.linvel();
        assert.deepEqual([v.x,v.y],[x,y]);
        recebidos.push(v); valores.push([x,y]);
        b.corpo.applyImpulse({x:0,y:(b.id?-1:1)*b.massa*F.PASSO*2},true);
      },
      depois() { passos.push(F.assinatura(sim)); }
    };
    sim.bolinhas.forEach((b,i)=>b.corpo.setLinvel({x:i?4:18,y:0},true));
    F.largar(sim);
    for (let i=0;i<60;i++) F.passo(sim);
    assert.equal(passos.length,60);
    assert.equal(new Set(recebidos).size,120);
    assert.deepEqual(recebidos.map(v=>[v.x,v.y]),valores);
    return {passos,valores};
  } finally { F.liberar(sim); }
}
if (isMainThread) {
  const p = analisarPistaDaBancada(B,"arena-batalha").pista;
  for (const salto of [true,false]) for (const ccd of [true,false]) {
    const controle = await reter("base",p,salto,ccd,false);
    for (const id of ["base","7","8","9","89","897"]) {
      assert.deepEqual(await reter(id,p,salto,ccd,false),controle);
      const noWorker = await new Promise((resolve,reject)=>{
        const w = new Worker(new URL(import.meta.url),{workerData:{id,p,salto,ccd},argv:[t,bancada]});
        w.once("message",resolve);
        w.once("error",reject);
      });
      assert.deepEqual(noWorker,controle);
      if (["7","897"].includes(id)) assert.deepEqual(await reter(id,p,salto,ccd,true),controle);
      console.log(JSON.stringify({id,salto,ccd,vetores:controle.valores.length,passos:controle.passos.length,
        inicial:controle.valores[0], final:controle.passos.at(-1),workerNode:true,bundleOriginal:["7","897"].includes(id)}));
    }
  }
} else {
  const {id,p,salto,ccd}=workerData;
  parentPort.postMessage(await reter(id,p,salto,ccd,false));
}
