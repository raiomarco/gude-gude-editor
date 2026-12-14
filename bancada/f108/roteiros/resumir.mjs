import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const confirmar=process.argv[3]==='confirmar', n=confirmar?21:9;
const t=process.argv[2],dados=readFileSync(t+'/evidencias/'+(confirmar?'ligacao':'tempos')+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const med=l=>{const s=l.slice().sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2};
const grupos=Map.groupBy(dados,d=>[d.tipo,d.cpu,d.id].join('/'));
if(process.argv[3]!=='parcial')assert.equal(grupos.size,confirmar?2:104);
const resumo=[];
for(const grupo of grupos.values()){
  const {tipo,cpu,id}=grupo[0];
  if(grupo.length!==n&&process.argv[3]==='parcial')continue;
  assert.equal(new Set(grupo.map(x=>x.i)).size,n);assert.equal(grupo.length,n);
  const a=[],b=[],g=[],aa=[];
  for(const r of grupo){
    assert(r.antes.load<10&&r.depois.load<10);
    assert(r.antes.mhz.every(x=>x>0)&&r.depois.mhz.every(x=>x>0));
    const [x,y,z]=r.ms,m=(x+y)/2;
    a.push(m);b.push(z);g.push(100*(1-z/m));aa.push(100*Math.abs(x-y)/m);
  }
  resumo.push({tipo,cpu,id,a:med(a),b:med(b),ganho:med(g),ruido:med(aa),maxAA:Math.max(...aa)});
}
const linhas=Map.groupBy(resumo,d=>d.tipo+'/'+d.cpu);
for(const [k,grupo] of linhas){
  for(const [categoria,filtrar] of [['oficiais',d=>d.id.startsWith('cima')],['estresse',d=>!d.id.startsWith('cima')&&d.id!=='ligacao'],['total',()=>true]]){
    const a=grupo.filter(filtrar);
    if(!a.length)continue;
    const ganho=med(a.map(d=>d.ganho)),ruido=med(a.map(d=>d.ruido));
    console.error([k,categoria,a.length,ganho.toFixed(2),ruido.toFixed(2),a.filter(d=>d.ganho>d.ruido).length].join('\t'));
  }
}
console.log('tipo\tcpu\tpista\tA_ms\tB_ms\tganho_pct\tAA_pct\tAA_max_pct');
for(const {tipo,cpu,id,a,b,ganho,ruido,maxAA} of resumo)console.log([tipo,cpu,id,a.toFixed(6),b.toFixed(6),ganho.toFixed(2),ruido.toFixed(2),maxAA.toFixed(2)].join('\t'));
