import {readFileSync,readdirSync} from "node:fs";
import assert from "node:assert/strict";
import {densa} from "./densas.mjs";
import {decodificar} from "./a/codigo.js";
import {definicaoV295} from "./bancada/casos-v295.mjs";
import * as F from "./a/fisica.js";
const B=await Promise.all(["a","c","e"].map(x=>import("./"+x+"/blocos.js")));
const log=o=>console.log(JSON.stringify(o));
const ler=f=>JSON.parse(readFileSync(f));
const teste=id=>ler("bancada/pistas-teste/"+id+".json");
const estresse=n=>ler("bancada/pistas-estresse/canhoes-"+n+".json");
const defs=Object.entries(B[0].PISTAS_OFICIAIS);
for(const dir of ["pistas-teste","pistas-estresse"])for(const f of readdirSync("bancada/"+dir)){
 const arq="bancada/"+dir+"/"+f;
 if(f.endsWith(".json"))defs.push([f,ler(arq)]);
 if(f.endsWith(".txt"))defs.push([f,decodificar(readFileSync(arq,"utf8"))]);
}
for(const id of ["bumper-espelho","bumper-lado","portal-s","portal-legado","parede-em-pedacos","ccd-rapidas"])defs.push([id,definicaoV295(id,teste)]);
for(const n of [1,16,31,32,33,64])for(const curvas of [6,7,109])for(const t of [false,true])defs.push([["densa",n,curvas,t].join("-"),densa(n,curvas,t)]);
const tang=densa(64);
const raio=B[0].montarPista(teste("botao-e-porta")).pista.botoes[0].raio+F.ESPESSURA/2;
for(const [i,b] of tang.blocos.filter(b=>b.tipo==="botao").entries())b.y=80+raio+(i%3-1)*1e-10;
defs.push(["tangencia",tang]);
for(const [nome,def] of defs)for(const [lados,encontros] of [[true,true],[false,true],[false,false]]){
 const [a,c,e]=B.map(b=>{
  const an=b.montarPista(structuredClone(def),{lados,encontros});
  if(an.pista)delete an.pista.msDosEncontros;
  return an;
 });
 assert.deepStrictEqual(e,c,nome+" montagem");assert.deepStrictEqual(e,a,nome+" v295");
 const p=e.pista;
 if(nome==="tangencia")assert.deepStrictEqual(p.botoes.slice(0,3).map(b=>b.naParede),[true,false,false]);
 log({tipo:"montagem",nome,lados,encontros,paredes:p?.paredes.length,chapados:p?.botoes.map(u=>u.naParede)});
}
function compilar(x){
 const s=readFileSync(x+"/editor.js","utf8");
 let t=s.slice(s.indexOf("function contornoDeGosma"),s.indexOf("// a faixa por onde o tiro voa"))+s.slice(s.indexOf("let choquesDoArrasto"),s.indexOf("// O CONTADOR DE PEÇAS"));
 t=t.replace("function intersecaoDosVoos(A, Bv) {","$& contagem.pares++;").replace("function voosDoCanhao(c) {","$& contagem.voos++;");
 const contagem={};
 const f=new Function("dentroDoPoligono","RAIO","ELEVACAO_DO_CANHAO","performance","contagem","let gestoDosVoos=null,emGesto=false;"+t+"\nreturn (an,mov)=>{emGesto=mov;avisarChoquesNoAr(an,mov)};")(B[0].dentroDoPoligono,F.RAIO,F.ELEVACAO_DO_CANHAO,{now:()=>tempo},contagem);
 return (pista,gesto)=>{contagem.voos=contagem.pares=0;const an={pista,avisos:[{texto:"anterior"}]};f(an,!!gesto,gesto);return {choques:an.choques,avisos:an.avisos,...contagem}};
}
let tempo=0,gestos;
const fs=["a","b","d"].map(compilar);
function comparar(nome,p,arrasto=true,delta=160){
 tempo+=delta;
 if(!arrasto)gestos=fs.map(()=>({}));
 const [a,b,d]=fs.map((f,i)=>f(p,arrasto?gestos[i]:null));
 for(const k of ["choques","avisos"])for(const x of [a,b])assert.deepStrictEqual(d[k],x[k],nome+" "+k);
 log({tipo:"avisos",nome,arrasto,delta,voos:d.voos,pares:d.pares,choques:d.choques.length,depois:[...new Set(d.choques.map(q=>q.depois))]});
 return d;
}
const montar=def=>B[0].montarPista(def,{lados:false}).pista;
for(const [nome,def] of defs.slice(0,38))comparar(nome,montar(def),false);
for(const n of [2,4,8,16,198]){
 const def=n===2?teste("canhoes-cruzados"):estresse(n),p=montar(def);
 comparar("abrir-"+n,p,false);comparar("pressionar",p);
 const original=structuredClone(def);
 for(const tipo of ["canhao","reta"]){
  const b=def.blocos.find(q=>q.tipo===tipo);
  if(!b)continue;
  for(const d of [7,12,-5]){b.x+=d;comparar(tipo+"-"+d,montar(def));}
 }
 comparar("desfazer",montar(original),false);
 const q=structuredClone(p),c=q.canhoes[0];
 comparar("novo gesto",q);
 const parado=comparar("parado",q);assert.equal(parado.pares,0);assert.equal(parado.voos,0);
 if(n===198)continue;
 const afetados=q.canhoes.filter(b=>b.area===c.area).length; c.area.lado++;assert.equal(comparar("área compartilhada",q).voos,afetados); c.area={...c.area};
 for(const [nome,fn] of Object.entries({
  altura:()=>c.altura=(c.altura||120)+25,direcao:()=>c.dir[0]+=.1,
  perto:()=>c.area.perto+=20,longe:()=>c.area.longe+=70,lado:()=>c.area.lado+=24,
  de:()=>c.de[1]++,gatilho:()=>c.gatilho[0]++,semArea:()=>{c.area=null;c.velocidade=12;c.duracao=3},
  velocidade:()=>c.velocidade++,duracao:()=>c.duracao++
 })){
  fn();const x=comparar(nome,q);assert.equal(x.voos,1,nome);
 }
 comparar("restaurar",p);
 const sem=comparar("sem piso",{...p,pisos:[]});
 const com=comparar("mover piso",{...p,pisos:[[[-50000,-50000],[50000,-50000],[50000,50000],[-50000,50000]]]});
 assert(sem.choques.length&&sem.choques.every(x=>x.depois==="caem da pista")&&com.choques.every(x=>x.depois==="continuam"));
 assert(!sem.pares&&!com.pares);
 comparar("inverter",{...p,canhoes:p.canhoes.toReversed()});
 comparar("intervalo",q,true,60);comparar("120ms",p,true,60);
 comparar("remover",{...p,canhoes:[]});assert.equal(comparar("reinserir",p).voos,n);
 comparar("soltar",p,false);
}
