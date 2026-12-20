import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
const pasta=new URL("dados/",import.meta.url);
const ler=nome=>readFileSync(new URL(nome,pasta));
const sha=b=>createHash("sha256").update(b).digest("hex");
const indice=new Map(ler("rgba/indice.tsv").toString().trim().split("\n").map(l=>{
  const [nome,ref,n]=l.split("\t");
  return [nome.split("-")[0],{nome,ref,n:Number(n)}];
}));
function obter(hash){
  const {nome,ref,n}=indice.get(hash);
  const b=gunzipSync(ler("rgba/"+(ref==="-"?nome:ref)));
  if(ref!=="-"){
    const delta=gunzipSync(ler("rgba/"+nome+".diff.gz"));
    assert.equal(delta.length,n*5);
    for(let i=0;i<delta.length;i+=5)b[delta.readUInt32LE(i)]=delta[i+4];
  }
  assert.equal(sha(b),hash);
  return b;
}
for(const hash of indice.keys())obter(hash);
const resumo=[];
for(const serie of ["fracionaria","final"]){
 for(const gpu of ["rtx","software"])for(const dpr of [1,2])for(const custo of serie==="final"?[2,9]:[2]){
  const nome=serie+"/"+gpu+"-"+dpr+"-"+custo+"-w0.jsonl.gz";
  const linhas=gunzipSync(ler(nome)).toString().trim().split("\n").map(JSON.parse);
  const env=linhas[0];
  assert.equal(env.base,"d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b");
  if(serie==="final")assert.equal(env.arvores.cores,"5cd839268c857e7e5d4b192a0b56a9d4b436ea9e");
  else assert(["99fe79f2ece644d23b5ac6e702e06a56c2c59dfa","e8b6fe778ae34d72640ee553ec9a658770a1300a"].includes(env.arvores.cores));
  assert.equal(env.chromium,"159.0.8154.6");
  assert.match(env.renderer,gpu==="rtx"?/RTX 4090/:/SwiftShader/);
  for(const campo of ["canvas","raster"])assert.equal(env[campo],gpu==="rtx"?"enabled":"disabled_software");
  assert(!linhas.some(x=>x.tipo==="erro"));
  if(serie==="final"){
    const teste=linhas.find(x=>x.tipo==="alinhada").resultados;
    assert.equal(teste.length,6);
    assert.equal(teste.filter(x=>x.args.length===8).length,5);
    assert(teste.every(x=>x.bytes===520*520*4));
  }
  for(const pista of ["canhoes-198","tudo-caro","cima4"]){
    const grupo=tipo=>linhas.filter(x=>x.caso?.pista===pista&&x.tipo===tipo);
    const [prova]=grupo("prova"),[amostra]=grupo("amostra"),fitas=grupo("fita"),aa=grupo("controle");
    assert.equal(prova.custo,custo);assert.equal(prova.caso.dpr,dpr);
    assert.equal(prova.quadros,29);
    assert(aa.length>=2&&aa.every(x=>x.estadoSHA256===prova.estadoSHA256));
    assert.equal(amostra.estadoSHA256,prova.estadoSHA256);
    const c=fitas.find(x=>x.id==="cores");
    assert.equal(c.cortes.length,1);
    assert.equal(c.fases.filter(([f])=>f.endsWith("/queda")).length,5);
    assert.equal(c.fases.filter(([f])=>f.includes("zoom")).length,10);
    for(const f of fitas){
      assert.deepEqual(f.cameras,c.cameras);assert.deepEqual(f.abertura,c.abertura);
      assert.deepEqual(f.cortes,c.cortes);assert.equal(f.worker,false);
    }
    const bytes=grupo("bytes").filter(x=>!x.extra);
    assert.equal(bytes.length,29);
    const ausentes=[],variacoes=[];
    for(const [i,x] of bytes.entries()){
      assert.equal(x.i,i);assert.equal(x.w,1280*dpr);assert.equal(x.h,720*dpr);
      const hashes=aa.map(a=>a.hashes[i]),b=amostra.quadrosB[i];
      assert.deepEqual(x.hashes,[hashes[0],hashes[1],b]);
      for(const [campo,u,v] of [["aa",0,1],["ac",0,2],["bc",1,2]]){
        const a=x.hashes[u],b=x.hashes[v],d=x[campo];
        assert.equal(d===null,a===b);
        if(d&&indice.has(a)&&indice.has(b)){
          const x1=obter(a),x2=obter(b);
          assert.equal(x1.length,x.w*x.h*4);
          const k=x1.findIndex((val,j)=>val!==x2[j]);
          assert.equal(k>>2,d.y*x.w+d.x);
          assert.deepEqual([...x1.subarray(k&~3,(k&~3)+4)],d.a);
          assert.deepEqual([...x2.subarray(k&~3,(k&~3)+4)],d.b);
        }
      }
      if(!hashes.includes(b))ausentes.push(i);
      if(new Set(hashes).size>1)variacoes.push(i);
    }
    assert.deepEqual(ausentes,prova.rgba);
    if(serie==="final")assert.deepEqual(ausentes,[]);
    const copias=c.copias.flat(),recortes=copias.filter(r=>r[5]!==1||r[6]!==1);
    if(serie==="final")assert.equal(recortes.length,0);
    resumo.push({serie,gpu,dpr,custo,pista,bases:aa.length,copias:copias.length,recortes:recortes.length,
      bytes:bytes.slice(1).reduce((n,x)=>n+x.w*x.h*4,0),variacoes,ausentes,primeiro:bytes[1].ac});
  }
 }
}
console.log(JSON.stringify(resumo,null,2));
