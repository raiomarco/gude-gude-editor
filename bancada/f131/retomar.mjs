// Preservar toda prova já obtida. Só retirar erros sem amostra da candidata.
import {readFileSync,writeFileSync,renameSync,mkdirSync} from "node:fs";
import assert from "node:assert/strict";
const [fonte,destino]=process.argv.slice(2);
const linhas=readFileSync(fonte,"utf8").trim().split("\n").map(JSON.parse);
const erros=linhas.filter(x=>x.tipo==="erro");
if(erros.length){
  mkdirSync(destino,{recursive:true});
  for(const e of erros){
    assert(e.caso.nome && e.erro.includes("O quadro fixo não foi desenhado"));
    assert(!linhas.some(x=>x.caso?.nome===e.caso.nome&&x.tipo!=="erro"));
  }
  const gravar=(nome,dados)=>writeFileSync(nome,dados.map(x=>JSON.stringify(x)).join("\n")+"\n",{flag:"wx"});
  gravar(destino+"/"+fonte.split("/").at(-1)+"."+Date.now(),erros);
  gravar(fonte+".novo",linhas.filter(x=>x.tipo!=="erro"));
  renameSync(fonte+".novo",fonte);
}
