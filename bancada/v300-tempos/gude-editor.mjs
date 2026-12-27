import fs from "node:fs";
import assert from "node:assert/strict";
import {serie,pistas,canhoes,definicao} from "./gude-serie.mjs";
import {real,ids,usarRelogioReal} from "./.local/gude-dom.mjs";
import * as B from "./.local/base/blocos.js";
usarRelogioReal();
const medir=(f,n=1)=>{const t=real.agora();for(let i=0;i<n;i++)f(i);return (real.agora()-t)/n};
const grupos={
  "codificar":["liga20",...canhoes], "codificar-rapido":canhoes,
  "montagem-editor":[...pistas,"soltas","cima1"], "lados-faixas":pistas,
  "arrasto-reuso":canhoes, "setas-caixa":[...pistas,"longa"],
  "reuso-editor":[...pistas,"cima4-corte","liga40"], "ima-grade":[...canhoes,"cima1"],
  "choques-cache":canhoes, "biblioteca-uma":[...canhoes,"cima1"]
};
// F107, pistas.mjs. Para 40 Ligações, encurtar o intervalo para cinco peças.
function pistaDeTeste(id){
  if(!id.startsWith("liga")&&id!=="soltas")return definicao(B,id);
  const passo=id==="liga20"?10:id==="liga40"?5:Infinity;
  const blocos=Array.from({length:200},(_,i)=>B.blocoNovo(i===0?"comeco":i===199?"final":
    Number.isFinite(passo)&&i%passo===1?"ligacao":"reta",i+1,i%20*1400-14000,Math.floor(i/20)*1400,0));
  for(let i=1;Number.isFinite(passo)&&i<199;i+=passo){
    for(const j of [i,i+1])B.encaixar(blocos[j],"entrada",0,B.conexoesDoBloco(blocos[j-1]).saida);
  }
  return {nome:"Teste",tema:"classico",jogo:"3.0",blocos};
}
const modulos=new Map();
async function editor(lado){
  if(!modulos.has(lado)){
    const raiz=".local/"+lado+"/", alvo="./.local/ed-"+lado+"/";
    fs.mkdirSync(alvo,{recursive:true});
    for(const f of fs.readdirSync(raiz).filter(x=>x.endsWith(".js")||x==="package.json"))fs.copyFileSync(raiz+f,alvo+f);
    fs.appendFileSync(alvo+"editor.js",`
export const E={abrirDefinicao,prepararSetas,imaPara,comecarArrasteDaBiblioteca,girarSelecao,copiar,colar,apagar,
  desfazer,refazer,testar,reanalisarRapido,cam,get blocos(){return rascunho.blocos},get setas(){return setas},
  get historico(){return historico},get analise(){return analise},marcar(id){marcados=new Set([id])},
  encontros(){msDosEncontros=2}};
`);
    const caminho=alvo+"externo.js", s=fs.readFileSync(caminho,"utf8");
    const t=s.replace("  recomecar();\n  return null;\n}\n// O QUE O TESTE","  return null;\n}\n// O QUE O TESTE");
    assert.notEqual(s,t);
    fs.writeFileSync(caminho,t+"\nexport {teste};\n");
    const {teste}=await import(caminho);
    const {E}=await import(alvo+"editor.js");
    modulos.set(lado,{E,teste});
  }
  return modulos.get(lado);
}
for(const [pr,lista] of Object.entries(grupos)){
  if(process.argv[2]&&!process.argv.slice(2).includes(pr)) continue;
  for(const pista of lista){
    const def=pistaDeTeste(pista);
    let codigo;
    await serie(pr,pista,async lado=>{
      const raiz="./.local/"+lado+"/", D=structuredClone(def), M=await import(raiz+"blocos.js"), r={};
      if(pr.startsWith("codificar")){
        const C=await import(raiz+"codigo.js");
        if(D.blocos.length>200){
          assert.throws(()=>C.codificar(D,"Bancada"),/No máximo 200 blocos/);
          r.recusada=D.blocos.length;
          Object.assign(D,definicao(B,"cima4-corte"));r.pecas=D.blocos.length;
        }
        let atual;
        r.gerar=medir(()=>{atual=C.codificar(D,"Bancada")});
        assert.ok(atual); codigo??=atual; assert.equal(atual,codigo);
        r.letras=codigo.length;return r;
      }
      if(pr==="montagem-editor"||pr==="lados-faixas"){
        const completa=pr==="lados-faixas";
        r.montar=medir(()=>M.montarPista(D,{lados:completa}),completa?1:4);
        if(completa)r.lados=globalThis.tempoLados;
        return r;
      }
      const {E,teste}=await editor(lado);
      document.getElementById("ed-setas").checked=false;document.getElementById("ed-ima").checked=true;
      if(pr==="biblioteca-uma")D.blocos=D.blocos.slice(0,Math.min(199,D.blocos.length-1));
      r.abrir=medir(()=>E.abrirDefinicao(D));
      E.cam.zoom=.45;
      const livres=E.blocos.filter(b=>! /^(comeco|final|portal|porta|botao)/.test(b.tipo)&&!M.BLOCOS[b.tipo].semGiro);
      if(pr==="reuso-editor"){
        teste.pista=null;
        r.testar=medir(()=>E.testar());
        if(pista==="cima4"){assert(!teste.pista&&E.analise.erros.some(e=>e.campo));return {recusa:r.testar}}
        assert.ok(teste.pista,JSON.stringify(E.analise.erros).slice(0,300));
        if(D.blocos.length<=200){
          const C=await import(raiz+"codigo.js");codigo??=C.codificar(D,"Bancada");
          r.abrirCodigo=medir(()=>{
            const {pista,analise}=C.lerPista(codigo,{paraEditar:true});
            E.abrirDefinicao(pista,M.chaveDaMontagem?{chave:M.chaveDaMontagem(pista),analise}:undefined);
          });
        }
      }else if(pr==="setas-caixa"){
        ids["ed-setas"].checked=true;
        r.primeira=medir(E.prepararSetas);
        r.repetir=medir(E.prepararSetas,4);
        r.setas=E.setas.length;assert(r.setas>0);
      }else if(pr==="arrasto-reuso"){
        for(const n of [1,20]){
          const move=livres.slice(0,n);
          E.encontros();E.reanalisarRapido();
          r["mover"+n]=medir(()=>{for(const b of move)b.x+=2;E.encontros();E.reanalisarRapido()},5);
        }
      }else if(pr==="ima-grade"){
        for(const n of [1,20,50]){
          if(livres.length<n)continue;
          const grupo=livres.filter((_,i)=>i%2===0).slice(0,n), movendo=new Set(grupo.map(b=>b.id));
          assert.equal(movendo.size,n);
          for(const b of grupo)b.x+=3;
          let ima;
          r["ima"+n]=medir(()=>{ima=E.imaPara(movendo)},n===1?10:2);
          r["encaixe"+n]=Number(!!ima);
          for(const b of grupo)b.x-=3;
          if(n===1){
            grupo[0].x+=80000;
            r.longe=medir(()=>{ima=E.imaPara(movendo)},10);assert(!ima);
            grupo[0].x-=80000;
          }
        }
      }else if(pr==="choques-cache"){
        const b=livres.find(b=>b.tipo==="canhao")??livres[0];E.marcar(b.id);
        r.canhoes=E.analise.pista.canhoes?.length??0;
        r.girar=medir(()=>E.girarSelecao(15));assert(E.historico.length);
        E.copiar(false);
        const total=E.blocos.length;
        r.apagar=medir(()=>E.apagar());assert.equal(E.blocos.length,total-1);
        r.desfazerRefazer=medir(()=>{E.desfazer();E.refazer()});
        if(total<=200){r.colar=medir(()=>E.colar([20,20]));assert.equal(E.blocos.length,total)}
      }else if(pr==="biblioteca-uma"){
        for(const tipo of ["reta","turbo_solto","canhao"]){
          E.comecarArrasteDaBiblioteca(tipo,{clientX:0,clientY:0});
          const mover=i=>{E.encontros();globalThis.dispatchEvent({type:"pointermove",clientX:600+i*4,clientY:350})};
          mover(0);assert.equal(E.blocos.length,D.blocos.length+1);
          r[tipo]=medir(i=>mover(i+1),5);
          globalThis.dispatchEvent({type:"pointercancel"});assert.equal(E.blocos.length,D.blocos.length);
        }
      }
      if(pr!=="choques-cache")delete r.abrir;
      return r;
    });
  }
}
