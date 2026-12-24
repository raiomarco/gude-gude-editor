// Regra do README: ganho = mediana de V − P acima do ruído (mediana de |V − V2|), com ≥5 de 6 pares acima dele. uso: node contas.mjs tempos.jsonl
import {readFileSync} from 'node:fs';
const l=readFileSync(process.argv[2],'utf8').trim().split('\n').map(JSON.parse).filter(d=>d.valida);
const med=a=>{const v=a.toSorted((x,y)=>x-y);return (v[(v.length-1)>>1]+v[v.length>>1])/2}, f=x=>x.toFixed(2).replace('.',',');
for(const d of l){const q=d.q.filter(([t])=>t>=3000&&t<8000),dt=q.slice(1).map(([t],i)=>t-q[i][0]).sort((a,b)=>a-b);
  d.m={Intervalo:med(dt),P95:dt[Math.ceil(.95*dt.length)-1],JS:med(q.map(x=>x[2])),'Passos/quadro':(q.at(-1)[3]-q[0][3])/(q.length-1)}}
console.log('| Célula | Braço | Métrica | V | P | V2 | Ruído | V − P | Pares |\n|---|---|---|---:|---:|---:|---:|---:|---:|');
for(const cel of new Set(l.map(d=>d.cel))){
  const de=(n,b)=>l.find(d=>d.cel===cel&&d.rodada===n&&d.lado===b);
  for(const b of new Set(l.filter(d=>d.cel===cel&&!/^V2?$/.test(d.lado)).map(d=>d.lado))) for(const m of ['Intervalo','P95','JS','Passos/quadro']){
    const r=[1,2,3,4,5,6].filter(n=>de(n,'V')&&de(n,'V2')&&de(n,b)); if(!r.length)continue;
    const g=x=>r.map(n=>de(n,x).m[m]), V=g('V'),P=g(b),W=g('V2'), R=med(V.map((v,i)=>Math.abs(v-W[i]))), D=V.map((v,i)=>v-P[i]), k=D.filter(x=>x>R).length;
    console.log(`| ${cel} | ${b} | ${m} | ${f(med(V))} | ${f(med(P))} | ${f(med(W))} | ${f(R)} | ${f(med(D))} | ${k}/${r.length}${r.length===6&&k>=5&&med(D)>R?' ✓':''} |`);
  }
}
