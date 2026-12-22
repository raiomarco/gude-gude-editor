// Diferença curta versus longa, com ruído A/A' normalizado pela longa.
import {readFileSync} from 'node:fs';
const dados=process.argv.slice(2).flatMap(f=>readFileSync(f,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse));
const grupos=new Map();
for(const r of dados.filter(r=>r.tipo==='trio-ganho'&&r.C>0)) {
 const k=`preparo=${r.empilharPreparo?'sim':'nao'}|${r.motor}|${r.pista}|${r.acao}`;
 if(!grupos.has(k))grupos.set(k,[]);
 grupos.get(k).push({g:100*(r.C-r.B)/r.C,ruido:100*Math.abs(r.A-r.Ap)/r.C});
}
const med=a=>{a=[...a].sort((x,y)=>x-y);const m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2};
console.log('caso\tcurta_vs_longa_med_%\tmin_%\tmax_%\tfavor_curta\truido_med_%\tclassificacao');
for(const [k,rs] of grupos){const g=rs.map(r=>r.g),m=med(g),n=med(rs.map(r=>r.ruido));console.log([k,m.toFixed(2),Math.min(...g).toFixed(2),Math.max(...g).toFixed(2),`${g.filter(x=>x>0).length}/${g.length}`,n.toFixed(2),m>n?'curta mais rápida':m < -n?'curta mais lenta':'no ruído'].join('\t'));}
