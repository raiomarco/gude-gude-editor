import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const {default:{PNG}}=await import(homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/pngjs/lib/png.js');
const raiz=process.argv[2], dir=join(raiz,"rgba");
const nomes=readdirSync(dir);
function ler(hash) {
  const nome=nomes.find(n=>n.startsWith(hash+"-"));
  assert(nome,hash);
  const [,w,h]=nome.match(/-(\d+)x(\d+)\./).map(Number);
  const buf=readFileSync(join(dir,nome));
  const bytes=nome.endsWith(".png")?PNG.sync.read(buf).data:gunzipSync(buf);
  assert.equal(bytes.length,w*h*4);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),hash);
  return {bytes,w,h};
}
const registro=new Map();
console.log(["arquivo","caso","quadro","A","B","largura","altura","pixels","esquerda","topo","direita","base","maxR","maxG","maxB","maxA"].join("\t"));
for(const l of readFileSync(join(raiz,"variantes.tsv"),"utf8").trim().split("\n").slice(1)) {
  const [arquivo,caso,quadro,hash]=l.split("\t"), id=[arquivo,caso,quadro].join("\t");
  if(!registro.has(id)){registro.set(id,hash);continue}
  const a=registro.get(id);
  const {bytes:x,w,h}=ler(a), {bytes:y,w:w2,h:h2}=ler(hash);
  assert.equal(w,w2); assert.equal(h,h2);
  let n=0,x0=w,y0=h,x1=-1,y1=-1;
  const d=[0,0,0,0];
  for(let i=0;i<x.length;i+=4) {
    if(x.readUInt32LE(i)===y.readUInt32LE(i))continue;
    const u=i/4%w,v=Math.floor(i/4/w);
    x0=Math.min(x0,u); y0=Math.min(y0,v); x1=Math.max(x1,u); y1=Math.max(y1,v);
    n++;
    for(let j=0;j<4;j++) d[j]=Math.max(d[j],Math.abs(x[i+j]-y[i+j]));
  }
  console.log([id,a.slice(0,10),hash.slice(0,10),w,h,n,x0,y0,x1,y1,...d].join("\t"));
}
