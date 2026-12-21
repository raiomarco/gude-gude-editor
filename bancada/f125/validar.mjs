import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const linhas=f=>readFileSync(f,"utf8").trim().split("\n");
const iguais=f=>linhas(f).filter(l=>l.startsWith("IGUAL"));
assert.equal(iguais("fisica.log").length,59);
assert.deepEqual(iguais("forcada.log").sort(),iguais("fisica.log").slice(2).sort());
const grade=linhas("grade.tsv").map(l=>l.split("\t"));
assert.equal(new Set(grade.map(l=>l[0])).size,22);
assert(grade.every(l=>l[5]==="OK"&&l[1]==="30"));
assert.equal(grade.reduce((s,l)=>s+Number(l[3]),0),664132381);
for(const nome of ["antes","pares","fatias","dez"]){
  const dados=linhas(nome+".jsonl").map(JSON.parse);
  const chaves=new Set(dados.map(({v,pista,modo,cp,i})=>[v,pista,modo,cp,i].join("-")));
  assert.equal(chaves.size,nome==="antes"?16:32);
  assert.equal(chaves.size,dados.length);
  for(const {v,ms:m,cp,threads} of dados){
    assert.equal(threads.passo,v==="worker"?"worker":"pagina");
    assert.equal(threads.mundo,threads.passo);
    assert(m.fimGrade<=m.passo&&m.vazio<m.bolinhas&&m.fimMundo<=m.bolinhas);
    if(cp) assert(m.largar>=m.bolinhas+1500&&m.passo>=m.largar);
    else assert(!m.largar&&m.inicio);
    if(cp&&["adiada","fatias","dez"].includes(v))assert(m.fatia>=m.bolinhas&&m.fimGrade>=m.fatia);
  }
  const testes=dados.filter(r=>r.cp&&r.ms.fatia);
  if(testes.length)console.log(nome,"prontas antes do clique",testes.filter(r=>r.ms.fimGrade<=r.ms.largar).length,"de",testes.length);
}
for(const arquivo of ["imagem.jsonl","lento.jsonl"]){
const imagens=linhas(arquivo).map(JSON.parse);
assert.equal(imagens.length,20);
for(const r of imagens){
  const ref=imagens.find(q=>q.v==="base"&&q.pista===r.pista&&q.modo===r.modo);
  assert.deepEqual({...r,v:"base"},ref);
}
}
console.log("OK");
