// Na pasta da auditoria ou com o diretório de dados como argumento.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const ler = nome => readFileSync((process.argv[2] || new URL("./dados/", import.meta.url).pathname)+"/"+nome,"utf8").trim();
const json = nome => JSON.parse(ler(nome+".json"));
const linhas = ler("fisica-antes.log").split("\n");
assert.equal(linhas.filter(l=>l.startsWith("IGUAL")).length,59);
assert.deepEqual(linhas.filter(l=>l.startsWith("DIFERENTE")),ler("base-negativo.log").split("\n").filter(l=>l.startsWith("DIFERENTE")));
const versao="159.0.8154.6";
let exclusivas=0;
for(const prefixo of ["","natural-"]){
  let trios=0,controles=0,variantes=0;

  for(const p of ["rtx","software"])for(const d of [1,2])for(const w of [1,0])for(const c of [2,9]){
    const arq=prefixo+[p,d,w,c].join("-")+".jsonl";
    const serie=ler(arq).split("\n").map(l=>JSON.parse(l));
    assert.equal(serie[0].tipo,"ambiente");
    for(const ambiente of serie.filter(r=>r.tipo==="ambiente")){
      assert.equal(ambiente.chromium,versao);assert.match(ambiente.renderer,p==="rtx"?/RTX 4090/:/SwiftShader/);
      assert.equal(ambiente.raster,p==="rtx"?"enabled":"disabled_software");
      assert.equal(ambiente.canvas,ambiente.raster);
      assert.equal(ambiente.base,"d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b");
      assert.equal(ambiente.arvores.antes,"23e6ce6ff50eaa41bdc948336807afb4893b352a");
    }
    assert(!serie.some(r=>r.tipo==="erro"));
    for(const pista of ["cima4","tudo-caro","canhoes-198"]){
      const grupo=serie.filter(r=>r.caso?.pista===pista);
      const provas=grupo.filter(r=>r.tipo==="prova");
      assert.equal(provas.length,1,arq);
      const [q]=provas;
      assert.equal(q.caso.dpr,d);assert.equal(q.custo,c);
      assert.equal(q.quadrosB.length,4);assert.equal(q.quadros,4);assert.deepEqual(q.estados,[]);
      const bases=grupo.filter(r=>r.tipo==="controle");
      assert(bases.length>=2);
      if(grupo.some(r=>r.tipo==="investigacao"))assert(q.aberturas>=300);
      assert(bases.every(b=>b.estadoSHA256===q.estadoSHA256));
      const faltam=[];
      for(const [i,h] of q.quadrosB.entries()){
        assert.match(h,/^[0-9a-f]{64}$/);
        if(!bases.some(b=>b.hashes[i]===h)&&!(!i&&grupo.some(r=>r.tipo==="controle-abertura"&&r.hash===h)))faltam.push(i);
      }
      assert.deepEqual(faltam,q.rgba);
      if(faltam.length){
        assert(bases.length>=300);
        exclusivas+=faltam.length;
        console.log({arq,pista,faltam,bases:bases.length});
      }
      const fitas=grupo.filter(r=>r.tipo==="fita");
      const alvo=fitas.find(r=>r.id==="antes");
      assert.equal(alvo.worker,!!w);
      assert.equal(alvo.cameras.length,3);
      for(const f of fitas)assert.deepEqual(f.cameras,alvo.cameras);
      assert.equal(!!alvo.pronta,!!w);
      controles+=bases.length;
      variantes+=q.variantes.length;
      trios++;
    }
  }
  console.log({prefixo,trios,controles,variantes});
}
for(const taxa of [4,1])for(const [a,b] of [["baseworker","worker"]]){
  const tempos=[a,b].map(repo=>[1,2].map(i=>json(["tempo",taxa,i,repo].join("-"))));
  for(const t of tempos.flat()){
    assert.equal(t.versao,versao);
    assert.equal(t.usouWorker,b==="worker");
    assert.equal(t.bolinhas,200);
    assert.deepEqual(t.cam,tempos[0][0].cam);
  }
  const medias=tempos.map(par=>par.reduce((s,t)=>s+t.marcas.lido,0)/2);
  console.log({taxa,a,b,medias,ganho:1-medias[1]/medias[0],preparo:tempos[1].map(t=>t.marcas.pronta-t.marcas.inicia3d)});
}
console.log({exclusivas});
if(exclusivas)process.exitCode=1;

// Diagnóstico independente da matriz da candidata. Conta as superfícies
// distintas após o terceiro quadro para cada imagem inicial observada.
import {readdirSync} from "node:fs";
const arquivos=readdirSync(process.argv[2] || new URL("./dados/",import.meta.url));
const fitas=arquivos.filter(a=>/^repetir-\d+\.jsonl$/.test(a))
  .flatMap(a=>ler(a).split("\n").map(JSON.parse)).filter(r=>r.tipo==="fita");
assert(fitas.length>0);
for(const r of fitas){
  assert.equal(Object.keys(r.camadas).length,6);
  if(r.id==="fatias")assert.equal(r.fatias,13);
}
for(const id of ["base","fatias"]){
  const amostras=fitas.filter(r=>r.id===id);
  const distintos=campo=>new Set(amostras.map(campo)).size;
  console.log(id,amostras.length,"imagens",distintos(r=>r.hash1),
    Object.fromEntries(Object.keys(fitas[0].camadas).map(k=>[k,distintos(r=>r.camadas[k])])));
}
const historicos=["a9888de714517178f9bd6ab92d9aff639b64c6d4d7126750b89e82299a15a4d7","20e05bc0dc76b8155315ba2ec8fd51d2e47cfdced28a077ce7bc39df4569018d","a6b9cf80953955913c158a153484a90ece1febf5326b7d77cf4e77e6c025f483"];
for(const arq of arquivos.filter(a=>/^repetir-\d+\.jsonl$/.test(a))){
  const grupo=ler(arq).split("\n").map(JSON.parse);
  const q=grupo.find(r=>r.tipo==="prova");
  if(q.quadrosB[1]!==historicos[0])continue;
  assert.deepEqual(q.quadrosB.slice(1),historicos);
  const alvo=grupo.find(r=>r.tipo==="fita"&&r.id==="fatias");
  for(const b of grupo.filter(r=>r.tipo==="fita"&&r.id==="base")){
    assert.deepEqual(b.cameras,alvo.cameras);
    assert.deepEqual(Object.keys(b.camadas).filter(k=>b.camadas[k]!==alvo.camadas[k]),["-8|-1|0"]);
  }
  console.log("F123 reproduzida em",arq);
}
