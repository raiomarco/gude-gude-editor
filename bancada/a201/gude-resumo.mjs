// As medianas de A e B são calculadas separadamente, com todas as tomadas.
// A coluna ganhosB conta em quantos blocos a média de B foi melhor.
import fs from "node:fs";
import assert from "node:assert/strict";
const ler=nome=>fs.readFileSync(new URL("dados/"+nome+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
const mediana=xs=>{
  const s=xs.toSorted((a,b)=>a-b);
  return (s[Math.floor(s.length/2)]+s[Math.floor((s.length-1)/2)])/2;
};
const numero=x=>x.toFixed(3);
console.log("serie,pista,acao,A,B,medianaA,medianaB,delta_pct,blocos,ganhosB,loadMin,loadMax");
for(const [nome,chaves] of Object.entries({
  ritmo:["real1","real8","fps1","fps8"],
  fisica:["montar","criar","recomecar","passo","checkpoint","lugares"],
  editor:["abrir","arrasto","codigo","pedir"],acoes:["botao","abrir","arrasto","testar2d","quadro2d","testar3d","quadro3d","zoom","recomecar","pedir","codigo"],
  checkpoint:["ms"],consulta:["ms","cpu"],passo:["ms","cpu"],piche:["ms","criar"],"chrome-checkpoint":["bandeira"],"chrome-contornos":["quadro2d","raster2d"]
})){
  const linhas=ler(nome);
  for(const [id,grupo] of Object.entries(Object.groupBy(linhas,l=>l.id))){
    const [A,B]=grupo.map(l=>l.lado);
    const cargas=grupo.flatMap(l=>[l.load1,l.fim]);
    for(const acao of chaves){
      const tempos=[],duplas=[];
      for(const bloco of Object.values(Object.groupBy(grupo,l=>l.i))){
        assert.deepEqual(bloco.map(l=>l.lado),[A,B,B,A]);
        const valores=bloco.map(l=>{
          const v=l.dados[acao];
          return v.ms??v.tempo??v;
        });
        assert(valores.every(Number.isFinite));
        tempos.push(valores);
        const delta=valores[1]+valores[2]-valores[0]-valores[3];
        duplas.push(nome==="ritmo"||acao==="lugares"?delta>0:delta<0);
      }
      const a=mediana(tempos.flatMap(t=>[t[0],t[3]])),b=mediana(tempos.flatMap(t=>[t[1],t[2]]));
      console.log([nome,id,acao,A,B,numero(a),numero(b),(100*(b/a-1)).toFixed(1),duplas.length,duplas.filter(Boolean).length,Math.min(...cargas),Math.max(...cargas)].join(","));
    }
  }
}
