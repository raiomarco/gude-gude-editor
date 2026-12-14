import {readFileSync} from "node:fs";
const dados = readFileSync(process.argv[2],"utf8").trim().split("\n").map(JSON.parse).filter(d => d.rodada>=0);
function med(x) {
  const v=x.toSorted((a,b)=>a-b);
  return (v[Math.floor(v.length/2)] + v[Math.floor((v.length-1)/2)]) / 2;
}
const f = x => +x.toFixed(2);
for (const nome of new Set(dados.map(d => d.nome))) {
  const linhas = dados.filter(d=>d.nome===nome).map(d=>d.ms);
  const efeito = (i,j) => {
    const ruido = med(linhas.map(x=>Math.abs(1-x[i+1]/x[i])*100));
    const ganhos = linhas.map(x=>(1-x[j]/x[i])*100);
    return {AA:f(ruido),ganho:f(med(ganhos)),acima:ganhos.filter(g=>g>ruido).length};
  };
  console.log(JSON.stringify({nome,n:linhas.length,medianas:[0,2,4].map(i=>f(med(linhas.map(x=>x[i])))),
    ligacao:efeito(0,2),podas:efeito(2,4),total:efeito(0,4)}));
}
