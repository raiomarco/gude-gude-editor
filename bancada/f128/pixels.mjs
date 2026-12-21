import {readFileSync,readdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const pasta=process.argv[2]??new URL("./dados/",import.meta.url).pathname;
const fonte=process.argv[3]??pasta+"/rgba";
function ler(hash,w,h){
  const dados=gunzipSync(readFileSync(fonte+"/"+hash+"-"+w+"x"+h+".rgba.gz"));
  assert.equal(dados.length,w*h*4);
  assert.equal(createHash("sha256").update(dados).digest("hex"),hash);
  return dados;
}
for(const arq of readdirSync(pasta).filter(x=>x.endsWith(".jsonl"))){
  const serie=readFileSync(pasta+"/"+arq,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  for(const falta of serie.filter(r=>r.tipo==="investigacao")){
    const {w,h,pista}=falta.caso;
    for(const [i,hash,[[ref]]] of falta.ausentes){
      const a=ler(ref,w,h),b=ler(hash,w,h);
      let pixels=0,max=0,x1=w,y1=h,x2=-1,y2=-1;
      for(let j=0;j<a.length;j+=4){
        if(a.readUInt32LE(j)===b.readUInt32LE(j))continue;
        pixels++;
        const x=j/4%w,y=Math.floor(j/4/w);
        x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
        for(let k=0;k<4;k++)max=Math.max(max,Math.abs(a[j+k]-b[j+k]));
      }
      const bases=serie.filter(q=>q.caso?.pista===pista&&q.tipo==="controle");
      const acertos=bases.filter(q=>q.hashes[i]===hash).length;
      console.log(JSON.stringify({arq,pista,i,hash,ref,bases:bases.length,acertos,pixels,max,x1,y1,x2,y2}));
    }
  }
}
for(const nome of readdirSync(fonte)){
  const m=nome.match(/^([a-f0-9]{64})-(\d+)x(\d+)\.rgba\.gz$/);
  assert(m,nome);
  ler(m[1],Number(m[2]),Number(m[3]));
}
