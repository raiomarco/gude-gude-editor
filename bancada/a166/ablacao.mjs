// Contas da ablação. uso: node ablacao.mjs [ablacao.jsonl]
// F = intervalo mediano; passos = passos da física por quadro (média); "sem física" = F médio − passos × custo de um passo, com o custo do passo medido no rastro.
import {readFileSync} from 'node:fs';
const l=readFileSync(process.argv[2]||'ablacao.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(d=>d.valida);
const med=a=>{const v=a.toSorted((x,y)=>x-y);return (v[(v.length-1)>>1]+v[v.length>>1])/2}, f=x=>x.toFixed(2);
for(const d of l){const q=d.q.filter(([t])=>t>=3000&&t<8000);d.F=med(q.slice(1).map(([t],i)=>t-q[i][0]));d.js=med(q.map(x=>x[2]));d.pq=(q.at(-1)[3]-q[0][3])/(q.length-1)}
const r=[...new Set(l.map(d=>d.rodada))], de=(n,b)=>l.find(d=>d.rodada===n&&d.lado===b);
console.log('ruído |V−V2| por rodada:',r.map(n=>f(Math.abs(de(n,'V').F-de(n,'V2').F))).join(' '),' mediana',f(med(r.map(n=>Math.abs(de(n,'V').F-de(n,'V2').F)))));
for(const b of new Set(l.map(d=>d.lado))) console.log(b.padEnd(4),'F',f(med(r.map(n=>de(n,b).F))),'JS do desenho',f(med(r.map(n=>de(n,b).js))),'passos/quadro',f(med(r.map(n=>de(n,b).pq))),'| média(V,V2) − braço:',r.map(n=>f((de(n,'V').F+de(n,'V2').F)/2-de(n,b).F)).join(' '),'| CPU alheia',r.map(n=>de(n,b).cpuAlheia).join(' '));
