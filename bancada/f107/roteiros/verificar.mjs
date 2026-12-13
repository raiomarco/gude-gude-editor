import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const [pasta, parcial] = process.argv.slice(2);
const ler = nome => readFileSync(join(pasta, nome), "utf8").trim().split("\n");
const log = nome => ler(nome+".log").map(JSON.parse);
const etapas = new Map(ler("etapas.tsv").map(l => l.split("\t").slice(1)));
const pendentes = [];
const feita = nome => {
  if (etapas.get(nome) === "0") return true;
  pendentes.push(nome);
  return false;
};
const total = {desenho:{fluxo:0,r5:0,"seis-cortes":0},worker:{fluxo:0,r5:0,"seis-cortes":0}};
const variantes = [];
const fisicas=[];
for(const g of ["fisica-grade-fina","fisica-codificar","fisica-worker"]) if(feita(g)) {
  const linhas=ler(g+".log");
  const i=linhas.findIndex(l=>l.endsWith("b340a53-v295.json"));
  assert(i>0);
  const iguais=l=>l.startsWith("IGUAL");
  assert.deepEqual([linhas.slice(0,i),linhas.slice(i)].map(a=>a.filter(iguais).length),[44,6]);
  fisicas.push(linhas.filter(iguais));
}
for(const f of fisicas) assert.deepEqual(f,fisicas[0]);
if(feita("checkpoint-sync") && feita("checkpoint-worker")){
  const dados=["checkpoint-sync","checkpoint-worker"].map(g=>log(g).map(c=>[c.caso,c.passos,c.final]));
  assert.equal(dados[0].length,6);
  assert.deepEqual(dados[0],dados[1]);
}
for(const etapa of ["identidade","lru","ganho","codigos"]) feita(etapa);
for(const perfil of ["software","rtx"]) for(const dpr of [1,2]) for(const custo of [2,9]) {
  for(const grupo of ["miniaturas","fluxo","r5","seis-cortes"]) {
    const etapa=grupo+"-"+perfil+"-dpr"+dpr+"-"+custo+"ms";
    if(!feita(etapa)) continue;
    const dados=log(etapa), ambiente=dados.find(d=>["ambiente","perfil"].includes(d.tipo));
    const rtx=perfil==="rtx", fluxo=grupo==="fluxo", r5=grupo!=="seis-cortes";
    assert.match(ambiente.renderer,rtx?/ANGLE \(NVIDIA, Vulkan/:/SwiftShader/i);
    assert.equal(ambiente.canvas,rtx?"enabled":"disabled_software");
    assert.equal(ambiente.base,"b340a53");
    assert(!dados.some(d=>d.tipo==="erro"));
    if(r5 && rtx) assert.equal(ambiente.intervaloRTX,200);
    if(grupo==="miniaturas"){
      const {provas}=dados.find(d=>d.tipo==="miniaturas");
      assert.deepEqual(provas[0],provas[1]);assert.deepEqual(provas[0],provas[2]);
      assert.equal(provas[0].length,7);
      continue;
    }
    const chave = r=>r5?r.caso:r.caso.nome;
    for(const nome of ["desenho-cache","desenho-worker","worker-sync","worker-testar-a4"]) {
      const desenho=nome.startsWith("desenho");
      const worker=nome==="desenho-worker"||nome==="worker-testar-a4";
      const provas=dados.filter(r=>r.tipo==="prova"&&r.nome===nome);
      assert.equal(new Set(provas.map(chave)).size,fluxo?2:r5?(desenho?16:18):(desenho?2:3),etapa);
      assert.equal(provas.reduce((s,r)=>s+r.quadros,0),fluxo?64:r5?(desenho?436:428):(desenho?188:282),etapa);
      for (const p of provas) {
        assert.deepEqual([p.rgba,p.estados,p.worker,p.custo,r5?p.dpr:p.caso.dpr],[[],[],worker,custo,dpr]);
        const controles=dados.filter(r=>r.tipo==="controle" && chave(r)===chave(p));
        assert(controles.length>=2);
        assert.equal(p.quadrosB.length,p.quadros);
        for(const [i,h] of p.quadrosB.entries()) {
          assert(controles.some(c=>c.hashes[i]===h) || (i===0 && dados.some(c=>c.tipo==="controle-abertura" && chave(c)===chave(p) && c.hash===h)));
        }
        if(fluxo){
          const fitas=dados.filter(c=>c.tipo==="fluxo" && p.caso.endsWith("/"+c.pista));
          const estado=({rgba,...resto})=>resto;
          const base=fitas.find(c=>c.id==="base").quadros;
          const alvo=fitas.find(c=>c.id===nome).quadros;
          assert.deepEqual(alvo.map(estado),base.map(estado));
          assert.equal(alvo.filter(q=>q.aberto).length,27);
          for(const q of alvo.filter(q=>q.aberto)) assert([q.camera.x,q.camera.y,q.camera.zoom].every(Number.isFinite));
          assert.deepEqual(alvo.map(q=>q.rgba),p.quadrosB);
        }
        if(p.variantes.length) variantes.push({etapa,nome,caso:chave(p),variantes:p.variantes});
        if(r5 && p.caso.startsWith("f52/")) assert.equal(p.intervaloReal??0,rtx?200:0);
        if(!r5){
          const fitas=dados.filter(r=>r.tipo==="fita" && chave(r)===chave(p));
          const fita=fitas.find(r=>r.id===nome);
          assert.equal(fita.cortes.length,6);
          assert.equal(fita.cameras.length,93);
          assert.deepEqual(fita.cameras,fitas.find(r=>r.id==="base").cameras);
        }
        total[desenho?"desenho":"worker"][grupo]+=p.quadros;
      }
    }
  }
}
console.log(JSON.stringify({total,variantes,pendentes},null,2));
if(!parcial) assert.deepEqual(pendentes,[]);
