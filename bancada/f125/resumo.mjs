import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const ler=nome=>readFileSync(nome+".jsonl","utf8").trim().split("\n").map(JSON.parse);
const arred=x=>x===undefined?"—":Math.round(x);
const linha=(...itens)=>console.log("| "+itens.join(" | ")+" |");
const titulo=(...colunas)=>{linha(...colunas);linha(...colunas.map(()=>"---"))};
const antes=ler("antes");
assert.equal(antes.length,16);
titulo("Pista","Versão","Saída","Modo","Vazio","Mundo","Fim do mundo","Bolinhas","Largar","Passo","Intervalo");
for(const {v,pista,cp,modo,ms:m} of antes){
  linha(pista,v,cp?"CP":"Início",modo,...[m.vazio,m.mundo,m.fimMundo,m.bolinhas,m.largar,m.passo,m.passo-m.fimMundo].map(arred));
}
if(process.argv[2]==="antes")process.exit();
const alvo=process.argv[2]||"dez";
const pares=ler(alvo);
assert.equal(pares.length,32);
console.log();
titulo("Pista","Saída","Modo","Versão","n","Vazio","Fim do mundo","Bolinhas","Grade pronta","Largar","Passo","Largar → passo");
for(const pista of ["cima1","tudo-caro"])for(const cp of [false,true])for(const modo of ["simples","3d"])for(const v of ["fina",alvo==="pares"?"adiada":alvo]){
  const grupo=pares.filter(r=>r.pista===pista&&r.cp===cp&&r.modo===modo&&r.v===v).map(r=>r.ms);
  assert.equal(grupo.length,cp?3:1);
  const med=fn=>arred(grupo.map(fn).sort((a,b)=>a-b)[Math.floor(grupo.length/2)]);
  linha(pista,cp?"CP":"Início",modo,v,grupo.length,...["vazio","fimMundo","bolinhas","fimGrade","largar","passo"].map(k=>med(m=>m[k])),cp?med(m=>m.passo-m.largar):"—");
}
