import {gunzipSync} from 'node:zlib';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=process.argv[2];
const tabela=readFileSync(join(dir,'frequencias.tsv'),'utf8').trim().split('\n').slice(1).map(l=>l.split('\t'));
const pasta=join(dir,'rgba');
const arquivos=readdirSync(pasta);
function ler(id){
  const arquivo=arquivos.find(x=>x.startsWith(id+'-'));
  const dados=gunzipSync(readFileSync(join(pasta,arquivo)));
  assert.equal(createHash("sha256").update(dados).digest("hex"),id);
  const [,largura,altura]=arquivo.match(/-(\d+)x(\d+)\.rgba\.gz$/);
  assert.equal(dados.length,largura*altura*4);
  return {dados,largura:+largura};
}
console.log('série\tcaso\tíndice\tcandidata\tbase\tpixels\tmáximo\talfas\tx1\ty1\tx2\ty2');
for (const [serie,caso,indice,alvo,quantidade,,candidata] of tabela) {
  if(candidata!=='1'||quantidade!=='0') continue;
  const pares=tabela.filter(x=>x[0]===serie && x[1]===caso && x[2]===indice && x[3]!==alvo);
  for (const [,,,base] of pares) {
    const {dados:a,largura:w}=ler(alvo),{dados:b}=ler(base);
    assert.equal(a.length,b.length);
    let n=0,max=0,alfas=0,x1=Infinity,y1=Infinity,x2=0,y2=0;
    for(let p=0;p<a.length;p+=4) {
      let delta=0;
      for(let k=0;k<4;k++) delta=Math.max(delta,Math.abs(a[p+k]-b[p+k]));
      if(a[p+3]!==b[p+3]) alfas++;
      if(!delta) continue;
      n++;
      max=Math.max(max,delta);
      const x=p/4%w,y=Math.floor(p/4/w);
      x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
    }
    console.log([serie,caso,indice,alvo,base,n,max,alfas,x1,y1,x2,y2].join('\t'));
  }
}
