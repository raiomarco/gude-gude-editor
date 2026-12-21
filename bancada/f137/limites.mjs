// Casos independentes da interface, inclusive entradas legadas sem área.
import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
function carregar(ref) {
  const fonte = execFileSync("git",["show",ref+":editor.js"],{encoding:"utf8"});
  const trecho = fonte.slice(fonte.indexOf("function contornoDeGosma"),fonte.indexOf("function faixaDoVoo"));
  return Function("RAIO","ELEVACAO_DO_CANHAO","gestoDosVoos",
    trecho+"\nreturn {choquesDosCanhoes,voosDoCanhao}")(10.5,25,null);
}
const [base,grade,cache] = ["d0b95eca","dd4bd869","638a44b9"].map(carregar);
const a = {bloco:1, de:[-500,0], dir:[1,0], gatilho:[-500,-40,-500,40],
  velocidade:20, duracao:1.7, altura:120, area:{perto:900,longe:1100,lado:80}};
const b = {...a,bloco:2,de:[0,-500],dir:[0,1],gatilho:[-40,-500,40,-500]};
let n=0;
function conferir(canhoes) {
  const p = {canhoes,pisos:[]};
  const esperado = JSON.stringify(base.choquesDosCanhoes(p));
  for(const versao of [grade,cache]) assert.equal(JSON.stringify(versao.choquesDosCanhoes(p)),esperado);
  n++;
}
assert(grade.voosDoCanhao(a).head);
assert(base.choquesDosCanhoes({canhoes:[a,b]}).length);
conferir([a,b]);
for (const k of ["gatilho","de","dir"]) for (const i of a[k].keys()) {
  const antes = a[k][i];
  a[k][i] += k==="dir" ? 0.07 : 35;
  conferir([a,b]);
  a[k][i] = antes;
  conferir([a,b]);
}
for (const k of ["perto","longe","lado"]) {
  a.area[k] += 100;
  conferir([a,b]);
}
a.altura += 60;
conferir([a,b]);
delete a.area;
conferir([a,b]);
a.velocidade += 4;
conferir([a,b]);
a.duracao += 0.3;
conferir([a,b]);
conferir([b,a]);
conferir([a]);
a.dir = [Math.SQRT1_2,Math.SQRT1_2];
a.duracao = 12;
assert(grade.voosDoCanhao(a).grade instanceof Map);
conferir([a,{...a,bloco:3}]);
console.log(n,"casos iguais nas duas candidatas");
