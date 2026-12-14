import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const [t, bancada] = process.argv.slice(2);
const {analisarPistaDaBancada} = await import(bancada + "/pista.mjs");
const B = await import(t + "/base/blocos.js");
const {defs} = await import(t + "/comum.mjs");
const codigos = await Promise.all(["base","pr","codificar","bancada295"].map(id=>import(t+"/"+id+"/codigo.js")));
for (const jogo of ["2.9","2.95","2.96"]) {
  const cods = codigos.map(m=>m.codificar({...defs["bumper-e-caixa"],jogo}, "Bancada", {so:"formato9"}));
  assert(cods.slice(0,3).every(c=>c===cods[0]));
  console.log(JSON.stringify({jogo, versoes:cods.map((c,i)=>codigos[i].decodificar(c).jogo),
    hashes:cods.map(c=>createHash("sha256").update(c).digest("hex"))}));
}
for (const id of ["base","merges/7","merges/8","merges/9","merges/89"]) {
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
