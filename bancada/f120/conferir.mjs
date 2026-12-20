import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
const pasta=new URL("dados/",import.meta.url);
const ler=nome=>readFileSync(new URL(nome,pasta));
const sha=b=>createHash("sha256").update(b).digest("hex");
const indice=new Map(!existsSync(new URL("rgba/indice.tsv",pasta))?[]:ler("rgba/indice.tsv").toString().trim().split("\n").map(l=>{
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
const registros=nome=>ler(nome+".log").toString().split("\n").filter(l=>l.startsWith("{")).map(JSON.parse);
for(const nome of ["camada","direita"]){
  const dados=registros(nome);
  assert.equal(dados.length,6);
  for(const perfil of ["sw","rtx"])for(const [id,w,h,delta] of [["tudo-caro",3305,2723,7],["cima4",2571,3501,9],["canhoes-198",3000,3000,0]]){
    const r=dados.find(x=>x.perfil===perfil&&x.id===id);
    assert.match(r.renderer,perfil==="rtx"?/RTX 4090/:/SwiftShader/);
    assert(r.tempos.every(t=>t.width===w && t.height===h));
    assert.equal(r.tempos[2].modo,nome==="camada"?"limite":"direita");
    const n=perfil==="sw"&&nome==="camada"?delta:0;
    assert.deepEqual(r.diferencas.map(d=>d.pixels),[0,n,n]);
    assert.equal(r.hashes[0],r.hashes[1]);
    assert.equal(r.hashes[0]===r.hashes[2],n===0);
  }
}
const cliques=registros("clique");
assert.deepEqual(cliques.map(x=>x.repo.split("-").at(-1)),["base","direita","direita","base"]);
for(const r of cliques){
  assert.equal(r.bolinhas,200);
  assert.deepEqual(r.cam,cliques[0].cam);
  assert.equal(r.cpuTaxa,"4");
  const m=r.marcas;
  assert(m.entrada<m.montada && m.montada<m.iniciaSim && m.iniciaSim<m.fimSim && m.fimSim<=m.inicia3d && m.inicia3d<m.preparado && m.preparado<m.fim3d && m.fim3d<=m.lido && m.lido<=m.rafSeguinte);
}
const resumo=[];
for(const [variante,shaEsperado] of Object.entries({
  limite:"14ac380ee5a15abc890d9abae495fef2f3d9c9ba",
  direita:"217e8843b86090269f930c20d17d7315f36babda"
})){
 for(const gpu of ["rtx","software"])for(const dpr of [1,2])for(const custo of variante==="limite"?[2]:[2,9]){
  const nome=variante+"/"+gpu+"-"+dpr+"-"+custo+"-w0.jsonl.gz";
  const linhas=gunzipSync(ler(nome)).toString().trim().split("\n").map(JSON.parse);
  const env=linhas[0];
  assert.equal(env.base,"d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b");
  assert.equal(env.arvores.cores,shaEsperado);
  assert.equal(env.chromium,"159.0.8154.6");
  assert.match(env.renderer,gpu==="rtx"?/RTX 4090/:/SwiftShader/);
  for(const campo of ["canvas","raster"])assert.equal(env[campo],gpu==="rtx"?"enabled":"disabled_software");
  assert(!linhas.some(x=>x.tipo==="erro"));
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
      assert.deepEqual(f.cortes,c.cortes);assert.deepEqual(f.copias,c.copias);assert.equal(f.worker,false);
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
    const copias=c.copias.flat();
    const frequencias=variacoes.map(i=>({i,candidata:amostra.quadrosB[i],hashes:aa.reduce((m,a)=>(m[a.hashes[i]]=(m[a.hashes[i]]||0)+1,m),{})}));
    resumo.push({variante,gpu,dpr,custo,pista,bases:aa.length,copias:copias.length,primeiro:c.copias[0].length,
      bytes:bytes.slice(1).reduce((n,x)=>n+x.w*x.h*4,0),frequencias,ausentes,exemplo:bytes[ausentes[0]]?.ac});
  }
 }
}
assert(resumo.every(x=>x.ausentes.length===0),"Quadro fora do conjunto de controles");
console.log(JSON.stringify(resumo,null,2));
