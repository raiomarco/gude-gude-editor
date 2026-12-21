// Na pasta da auditoria ou com o diretório de dados como argumento.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const ler = nome => readFileSync((process.argv[2] || new URL("./dados/", import.meta.url).pathname)+"/"+nome,"utf8").trim();
const json = nome => JSON.parse(ler(nome+".json"));
const linhas = ler("fisica-antes.log").split("\n");
assert.equal(linhas.filter(l=>l.startsWith("IGUAL")).length,59);
assert.deepEqual(linhas.filter(l=>l.startsWith("DIFERENTE")),ler("base-negativo.log").split("\n").filter(l=>l.startsWith("DIFERENTE")));
const versao="159.0.8154.6";
let bytes=0, divergencias=0;
for (const pista of ["cima1","cima2","cima3","cima4","tudo-caro","apocalipse","pecas-v25"]) {
  for(const perfil of ["rtx","sw"]){
    for(const variante of ["camada","fatias"]){
      const d=json([variante,perfil,pista].join("-"));
      assert.equal(d.id,pista);
      assert.equal(d.perfil,perfil);
      assert.equal(d.versao,versao);
      assert.equal(d.canvas,perfil==="rtx"?"enabled":"disabled_software");
      assert.equal(d.raster,d.canvas);
      assert(d.pedras>0);
      for(const t of d.tempos)assert.equal(t.width*t.height*4,d.bytes);
      assert.equal(d.diferencas[0].pixels,0);
      if(variante==="camada"&&perfil==="sw"){
        assert(d.diferencas[1].pixels>0);
        divergencias+=d.diferencas[1].pixels;
      }else{
        if(variante==="fatias")bytes+=d.bytes;
        assert(d.diferencas.every(x=>x.pixels===0));
        assert.equal(new Set(d.hashes).size,1);
      }
    }
  }
}
console.log({bytes,divergencias});
let exclusivas=0;
for(const prefixo of ["","natural-"]){
  let trios=0,controles=0,variantes=0;
  const progresso={};
  for(const p of ["rtx","software"])for(const d of [1,2])for(const w of [1,0])for(const c of [2,9]){
    const arq=prefixo+[p,d,w,c].join("-")+".jsonl";
    const serie=ler(arq).split("\n").map(l=>JSON.parse(l));
    assert.equal(serie[0].tipo,"ambiente");
    for(const ambiente of serie.filter(r=>r.tipo==="ambiente")){
      assert.equal(ambiente.chromium,versao);
      assert.equal(ambiente.raster,p==="rtx"?"enabled":"disabled_software");
      assert.equal(ambiente.canvas,ambiente.raster);
      assert.equal(ambiente.base,"d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b");
      assert.equal(ambiente.arvores.antes,w?"cd135f43e9e45785cb85df73539efee9db18342f":"4161c8005daf54f7a3228f0c0b9a4f2de22f3c48");
    }
    assert(!serie.some(r=>r.tipo==="erro"));
    for(const pista of ["cima4","tudo-caro","canhoes-198"]){
      const grupo=serie.filter(r=>r.caso?.pista===pista);
      const provas=grupo.filter(r=>r.tipo==="prova");
      assert.equal(provas.length,1,arq);
      const [q]=provas;
      assert.equal(q.caso.dpr,d);assert.equal(q.custo,c);
      assert.equal(q.quadros,4);assert.deepEqual(q.estados,[]);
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
      const total={"cima4":13,"tudo-caro":22,"canhoes-198":0}[pista];
      if(!prefixo||!total)assert.equal(alvo.fatias??0,total);
      if(total)(progresso[[p,w,pista]]??=[]).push(alvo.fatias??0);
      controles+=bases.length;
      variantes+=q.variantes.length;
      trios++;
    }
  }
  console.log({prefixo,trios,controles,variantes,progresso});
}
for(const taxa of [4,1])for(const [a,b] of [["base","antes"],["baseworker","worker"]]){
  const tempos=[a,b].map(repo=>[1,2].map(i=>json(["tempo",taxa,i,repo].join("-"))));
  for(const t of tempos.flat()){
    assert.equal(t.versao,versao);
    assert.equal(t.usouWorker,b==="worker");
    assert.equal(t.bolinhas,200);
    assert.deepEqual(t.cam,tempos[0][0].cam);
  }
  const medias=tempos.map(par=>par.reduce((s,t)=>s+t.marcas.lido,0)/2);
  console.log({taxa,a,b,medias,ganho:1-medias[1]/medias[0],fatias:tempos[1].map(t=>t.fatias)});
}
const origem=json("origem");
assert.equal(origem.base,origem.dom);
assert.equal(origem.variantes.length,3);
for(const v of origem.variantes){
  assert.equal(v.worker,v.copia);
  assert.notEqual(v.worker,origem.base);
}
const ciclo=json("ciclo");
assert.deepEqual(ciclo.erros,[]);
const {troca,volta,reabertura}=ciclo.dados;
assert(troca>0 && volta>troca && reabertura>volta);
console.log({exclusivas});
if(exclusivas)process.exitCode=1;
