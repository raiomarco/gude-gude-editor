import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {runInNewContext} from "node:vm";
const base="5299be87ce43086fd786c780f135676cb8c8be94", candidata="5006c2654ace246ff61f56675d5714ad382d3bae";
const git=(...a)=>execFileSync("git",a,{encoding:"utf8"}).trimEnd();
assert.equal(git("rev-parse",candidata+"^"),base);
assert.deepEqual(git("diff","--name-only",base,candidata).split("\n"),["editor.js","externo.js","teste-no-worker.js","teste-worker.js"]);
const fonte=(ref,arq)=>execFileSync("git",["show",ref+":"+arq+".js"],{encoding:"utf8"});
const entre=(texto,inicio,fim)=>{
  const i=texto.indexOf(inicio),j=texto.indexOf(fim,i+inicio.length);
  assert(i>=0&&j>i);
  return texto.slice(i,j);
};
const sem=(s,inicio,fim)=>s.replace(entre(s,inicio,fim),"");
function igual(nome,a,b){
  assert(a===b,nome);
  console.log(nome, Buffer.byteLength(a),"bytes iguais",createHash("sha256").update(a).digest("hex"));
}
const editor=r=>fonte(r,"editor"), externo=r=>fonte(r,"externo");
const guarda='      if (opcoesExternas.aoPrepararTeste?.somenteWorker) {';
const chamada='      prepararPista(montagem.analise.pista);';
igual("editor sem a guarda exclusiva",editor(base),sem(editor(candidata),guarda,chamada));
const bloco=s=>entre(s,chamada,'// ---------- CHOQUE NO AR');
igual("preparo e revisão",bloco(editor(base)),bloco(editor(candidata)));
const fora=s=>sem(s,"async function recomecarNoWorker(","function opcoesDaSimulacaoDoTeste()");
igual("externo fora de recomecarNoWorker e ativação",fora(externo(base)),fora(externo(candidata)).replace("if (querWorker) aoPrepararTeste.somenteWorker = true;\n",""));
const local=s=>entre(s,"function opcoesDaSimulacaoDoTeste()","function mostrarSimulacaoDoTeste(");
igual("opções e montagem local",local(externo(base)),local(externo(candidata)));
for (const r of [base,candidata]) for(const modo of ["normal","exceção","sem callback","worker"]){
  const fila=[],m={chave:"x",analise:{pista:{}}};
  const falha=new Error("preparo");
  let ocioso;
  const ctx={m,EXTERNO:true,aberto:true,rascunho:{},$:()=>({hidden:false}),
    montagemCompleta:m,preparoAgendado:null,arraste:false,arrasteDaBandeira:false,montagemPendente:false,
    podeTestar:()=>true,setTimeout:fn=>fn(),requestIdleCallback:fn=>{ocioso=fn},
    prepararPista:p=>{assert.equal(p,m.analise.pista);fila.push("preparo");if(modo==="exceção")throw falha},
    opcoesExternas:modo==="sem callback"?{}:{aoPrepararTeste:async (montagem,rever)=>{
      fila.push("callback",rever());ctx.arraste=true;fila.push(rever());
    }}};
  if(modo==="worker" && r===candidata) ctx.opcoesExternas.aoPrepararTeste.somenteWorker=true;
  runInNewContext(entre(editor(r),"function agendarPreparoDoTeste(","// ---------- CHOQUE NO AR")+"agendarPreparoDoTeste(m)",ctx);
  const executar=()=>ocioso({timeRemaining:()=>10});
  if(modo==="exceção")assert.throws(executar,e=>e===falha);
  else await executar();
  assert.deepEqual(fila,[...(modo==="worker"&&r===candidata?[]:["preparo"]),...(["normal","worker"].includes(modo)?["callback",true,false]:[])]);
  console.log(r.slice(0,7),modo,...fila);
}
