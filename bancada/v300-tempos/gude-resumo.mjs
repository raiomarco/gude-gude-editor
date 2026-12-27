import fs from "node:fs";
import assert from "node:assert/strict";
const mediana=lista=>{const v=[...lista].sort((a,b)=>a-b),m=v.length>>1;return v.length%2?v[m]:(v[m]+v[m-1])/2};
export function resumo(){
  const saida=[];
  for(const arq of fs.readdirSync("dados").filter(x=>x.endsWith(".jsonl")).sort()){
    const grupos=new Map();
    for(const [i,linha] of fs.readFileSync("dados/"+arq,"utf8").trim().split("\n").entries()){
      const x=JSON.parse(linha);
      if(!x.valido)continue;
      assert.ok(Math.max(...x.load1)<=12);
      assert.deepEqual(x.amostras.map(a=>a.lado),[x.base,x.pr,x.pr,x.base]);
      for(const campo of Object.keys(x.amostras[0].dados)){
        const chave=[x.base,x.pista,campo].join("/");
        if(!grupos.has(chave))grupos.set(chave,[]);
        const [a,b,c,d]=x.amostras.map(a=>a.dados[campo]);
        assert.ok([a,b,c,d].every(Number.isFinite));
        grupos.get(chave).push({a:(a+d)/2,b:(b+c)/2,aa:Math.abs(a-d),linha:i+1});
      }
    }
    for(const [chave,lista] of grupos){
      const [base,pista,campo]=chave.split("/"), zero=lista.some(x=>x.a===0);
      const m=fn=>mediana(lista.map(fn)), escala=x=>zero?1:100/x.a;
      const delta=m(x=>(x.b-x.a)*escala(x)), ruido=m(x=>x.aa*escala(x));
      saida.push({id:arq.slice(0,-6),base,pista,campo,antes:m(x=>x.a),depois:m(x=>x.b),delta,ruido,
        unidade:zero?"absoluta":"%",visivel:Math.abs(delta)>ruido,linhas:lista.map(x=>x.linha)});
    }
  }
  return saida;
}
if(import.meta.main)for(const r of resumo()){
  const {id,base,pista,campo,antes,depois,delta,ruido,unidade,visivel,linhas}=r;
  console.log(id,base,pista,campo,antes.toFixed(3),depois.toFixed(3),delta.toFixed(1)+(unidade==="%"?"%":" (absoluta)"),ruido.toFixed(1),visivel?"*":"=",linhas.length);
}
