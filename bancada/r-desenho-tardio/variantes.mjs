import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {conferirRGBA} from './rgba.mjs';
const pasta=new URL('./dados/imagem/',import.meta.url);
const imagens=conferirRGBA();
function bytes(hash){
 const linha=readFileSync(new URL('rgba/indice.tsv',pasta),'utf8').split('\n').find(x=>x.startsWith(hash));
 if(!linha)return null;
 const [nome,ref]=linha.split('\t');
 const ler=n=>gunzipSync(readFileSync(new URL('rgba/'+n,pasta)));
 if(ref==='-')return ler(nome);
 const b=ler(ref), delta=ler(nome+'.diff.gz');
 for(let i=0;i<delta.length;i+=5)b[delta.readUInt32LE(i)]=delta[i+4];
 return b;
}
function contar(a,b){
 if(!a||!b)return ['',''];
 assert.equal(a.length,b.length);
 let pixels=0,max=0;
 for(let i=0;i<a.length;i+=4)if(a.readUInt32LE(i)!==b.readUInt32LE(i)){
   pixels++;
   for(let j=i;j<i+4;j++)max=Math.max(max,Math.abs(a[j]-b[j]));
 }
 return [pixels,max];
}
const linhas=['perfil\tpista\ti\tsha256\tbase\tcandidata\tcontrole300\tpesquisado\texclusivo\tRGBA\tpixels_vs_base1\tmax_canal'];
for(const f of readdirSync(pasta).filter(n=>n.endsWith('.jsonl.gz')).sort()){
 const dados=gunzipSync(readFileSync(new URL(f,pasta))).toString().trim().split('\n').map(JSON.parse);
 for(const pista of ['cima4','tudo-caro']){
  const get=t=>dados.filter(x=>x.caso?.pista===pista&&x.tipo===t);
  const A=get('controle'), B=get('amostra'), lote=get('lote')[0];
  if(lote)assert.equal(A.length,lote.primeira+299);
  for(let i=0;i<12;i++){
   const a=A.map(x=>x.hashes[i]).filter(Boolean), b=B.map(x=>x.quadrosB[i]);
   const todos=new Set([...a,...b]);
   if(todos.size===1)continue;
   const base=bytes(a[0]);
   for(const h of todos){
    const exclusivo=!a.includes(h), pesquisa=B.some(x=>x.ausentes.includes(i)&&x.quadrosB[i]===h);
    if(pesquisa){assert(lote);assert(imagens.has(h))}
    const freq=v=>v.filter(x=>x===h).length;
    linhas.push([f.split('.')[0],pista,i,h,freq(a),freq(b),lote?freq(a.slice(lote.primeira-1)):'',+pesquisa,+exclusivo,+imagens.has(h),...contar(base,bytes(h))].join('\t'));
   }
  }
 }
}
writeFileSync(new URL('../variantes.tsv',pasta),linhas.join('\n')+'\n');
console.log(linhas.length-1,'linhas',imagens.size,'imagens');
