// Resumo da medida pareada. uso: node contas-pareado.mjs   (só repetições com CPU alheia ≤ 25%)
import {readFileSync} from 'node:fs';
const l=readFileSync('pareado.jsonl','utf8').trim().split('\n').map(JSON.parse), f=x=>x.toFixed(2).replace('.',',');
const med=a=>{const v=a.toSorted((x,y)=>x-y);return (v[(v.length-1)>>1]+v[v.length>>1])/2};
for(const cpu of [4,1]){
  const r=l.filter(x=>x.cpu===cpu&&x.cpuAlheia<=25).slice(0,4), g=(x,b,m='total')=>x.bracos.find(y=>y.lado===b)[m];
  if(!r.length) continue;
  console.log(`\nCPU ${cpu}×: ${r.length} repetições válidas de ${l.filter(x=>x.cpu===cpu).length}; CPU alheia ${r.map(x=>x.cpuAlheia).join(' ')}; quadros por braço ${Math.min(...r.flatMap(x=>x.bracos.map(b=>b.quadros)))} ou mais`);
  console.log('| Braço | JS | Raster | Commit | Total | V − braço, por repetição | |V − V2| | Acima do ruído |\n|---|---:|---:|---:|---:|---|---|---:|');
  const R=r.map(x=>Math.abs(g(x,'V')-g(x,'V2')));
  for(const b of ['V','V2','BMP','ENXUTO','TUDO','SBK']){const D=r.map(x=>g(x,'V')-g(x,b));
    console.log(`| ${b} | ${['js','raster','commit','total'].map(m=>f(med(r.map(x=>g(x,b,m))))).join(' | ')} | ${b==='V'?'—':D.map(f).join(' ')} | ${b==='V'?R.map(f).join(' '):''} | ${/^V/.test(b)?'':D.filter((d,i)=>d>R[i]).length+'/'+r.length} |`);}
}
