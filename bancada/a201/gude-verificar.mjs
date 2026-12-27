import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {inflateSync} from "node:zlib";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const texto=f=>readFileSync(new URL("dados/"+f,import.meta.url),"utf8");
const ler=f=>texto(f+".jsonl").trim().split("\n").map(JSON.parse);
const lados=["checkpoint","piche","contornos"];
for(const [lado,sha] of Object.entries({checkpoint:"771fc5c5",piche:"4db35720",contornos:"bd8f59d7"})){
  const git=(...args)=>execFileSync("git",args);
  assert.equal(git("rev-parse","--short=8",sha+"^").toString().trim(),"70f84389");
  for(const nome of ["fisica.js","blocos.js","desenho.js","editor.js","externo.js"]){
    assert(git("show",sha+":"+nome).equals(readFileSync(".gude-a201/"+lado+"/"+nome)));
  }
  const casos=texto(lado+".txt");
  assert.equal(casos.match(/^IGUAL/gm)?.length,13);
  assert.equal(casos.match(/ACUSOU \(OK\)/g)?.length,4);
  const ref=texto("referencias-"+lado+".txt");
  assert.equal(ref.match(/^IGUAL/gm)?.length,64);
  assert.equal(ref.match(/^OK:/gm)?.length,9);
}
for(const nome of ["imagem","imagem-rtx"]){
  const imagens=ler(nome);
  assert.equal(imagens.length,50);
  const grupos=Object.groupBy(imagens,x=>x.id+"/"+x.dpr);
  assert.equal(Object.keys(grupos).length,10);
  for(const g of Object.values(grupos)){
    assert.deepEqual(g.map(r=>r.lado),["pura","junta",...lados]);
    for(const {dados} of g){
      assert.equal(dados.length,12);
      const refs=nome==="imagem"?[]:ler("variantes-rtx").filter(l=>l.id===g[0].id&&l.dpr===g[0].dpr);
      for(const [i,q] of dados.entries()){
        assert((refs.length?refs:[g[0]]).some(l=>JSON.stringify(l.dados[i])===JSON.stringify(q)));
      }
    }
  }
}
const variantes=ler("variantes-rtx");
for(const grupo of Object.values(Object.groupBy(variantes,l=>l.id+"/"+l.dpr)))assert.equal(grupo.length,32);
const hashes=new Set(variantes.filter(l=>l.id==="cima1"&&l.dpr===1).map(l=>l.dados[10][5]));
const rgba=inflateSync(readFileSync(new URL("dados/cima1-rtx.rgba.z",import.meta.url)));
assert.equal(rgba.length,1280*800*4);
for(const {sha256,delta} of ler("cima1-rtx")){
  const copia=Buffer.from(rgba);
  for(const [i,v] of delta)copia[i]=v;
  assert.equal(createHash("sha256").update(copia).digest("hex"),sha256);
  assert(hashes.delete(sha256));
}
assert.equal(hashes.size,0);
const dados=ler("extra");
assert.equal(dados.filter(r=>r.passos===600&&r.bolinhas===1000).length,2);
assert.equal(dados.filter(r=>r.total).reduce((s,r)=>s+r.pontos,0),57);
assert(ler("completo").length===4&&ler("completo").every(l=>l.dados.liberou&&l.dados.chegaram));
assert.equal(ler("dupla")[0].dados.depois,201);
assert.deepEqual(ler("teto").map(l=>l.dados.teto),[96,320,320]);
assert.equal(ler("limite")[0].dados.retidos,320);
assert.equal(ler("ritmo").length,16);
assert.equal(texto("resumo.csv"),execFileSync(process.execPath,["bancada/a201/gude-resumo.mjs"],{encoding:"utf8"}));
console.log("OK, três protótipos, física, controles, imagens, ações e medianas.");
