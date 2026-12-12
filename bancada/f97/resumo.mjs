import {readFileSync,existsSync,readdirSync} from "node:fs";
import {med} from "./densas.mjs";
import assert from "node:assert/strict";
const ler=f=>readFileSync("ev/"+f+".log","utf8").trim().split("\n").filter(s=>s.startsWith("{")).map(s=>JSON.parse(s));
const imprimir=o=>console.log(JSON.stringify(o,(_,v)=>typeof v==="number"?Number(v.toFixed(3)):v));
const feitas=readFileSync("ev/feitas","utf8").trim().split("\n").filter(Boolean);
for(const f of feitas){
 const rows=ler(f);
 if(f.startsWith("ganho")){
  for(const [nome,amostras] of Object.entries(Object.groupBy(rows.filter(r=>r.nome),r=>r.nome))){
   const metricas={};
   for(const k of ["quadroMs","sincronizadoMs","rapido","choquesMs"]){
    const dados=Object.values(Object.groupBy(amostras,r=>r.rodada)).map(serie=>{
      assert.equal(serie.length,4);
      const valores=Object.fromEntries(serie.map(({id,quadros})=>{
        const mov=quadros.filter(q=>q.rotulo.startsWith("movimento")&&q.recalculos===1);
        assert.equal(mov.length,8);assert(mov.every(q=>Number.isFinite(q[k])));
        return [id,med(mov.map(q=>q[k]))];
      }));
      const {base,aa,nova,v295}=valores,controle=(base+aa)/2;
      return {v295,base,aa,nova,controle,delta:controle-nova,ruido:Math.abs(base-aa),ganho:100*(1-nova/controle),aaPct:100*Math.abs(base-aa)/controle};
    });
    metricas[k]={...Object.fromEntries(Object.keys(dados[0]).map(k=>[k,med(dados.map(d=>d[k]))])),n:dados.length,vitorias:dados.filter(d=>d.delta>d.ruido).length};
   }
   imprimir({f,nome,...metricas});
  }
 }else if(/^(r5|cortes|pixels)-/.test(f)){
  const provas=rows.filter(r=>r.tipo==="prova");
  assert(provas.length);
  for(const q of provas){assert.equal(q.rgba.length+q.estados.length,0);assert.equal(q.quadros,q.quadrosB.length);}
  const tot=Object.fromEntries(Object.entries(Object.groupBy(provas,p=>p.nome+"-"+p.ref)).map(([k,l])=>[k,l.reduce((v,p)=>v+p.quadros,0)]));
  imprimir({f,provas:provas.length,tot,variantes:provas.filter(p=>p.variantes.length).map(p=>[p.caso??p.nome,p.ref,p.variantes])});
 }
}
