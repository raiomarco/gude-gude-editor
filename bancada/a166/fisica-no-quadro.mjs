import {readFileSync} from 'node:fs'; import {gunzipSync} from 'node:zlib';
const d=Object.fromEntries(readFileSync('rastros.jsonl','utf8').trim().split('\n').map(JSON.parse).map(x=>[x.lado,x]));
for(const l of ['V','SBK']){
 const ev=JSON.parse(gunzipSync(readFileSync('/tmp/a166-rastros/r-'+l+'.json.gz')));
 const raf=ev.filter(e=>e.name==='FireAnimationFrame'&&e.ph==='X').sort((a,b)=>a.ts-b.ts); const fim=raf.at(-1).ts;
 const m=raf.filter(e=>e.ts>=fim-5e6&&e.ts<fim); const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
 const fz=m.reduce((s,e)=>s+e.dur,0)/m.length/1000;
 const q=d[l].q.filter(x=>x[0]>=d[l].q.at(-1)[0]-5000), pq=(q.at(-1)[3]-q[0][3])/(q.length-1), js=q.reduce((s,x)=>s+x[2],0)/q.length;
 const F=(q.at(-1)[0]-q[0][0])/(q.length-1), p=(fz-js)/pq;
 console.log(l,'F médio',F.toFixed(2),'callback',fz.toFixed(2),'desenho JS',js.toFixed(2),'passos/quadro',pq.toFixed(2),'física por passo ≈',p.toFixed(2),'custo sem física',(F-(fz-js)).toFixed(2),'multiplicador 1/(1−p/16,67) =',(1/(1-p/16.667)).toFixed(2));
}
