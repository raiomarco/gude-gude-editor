// Mede a distância até a primeira base do trio, preservando a referência
// mesmo quando existem várias variantes da base para o mesmo quadro.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {gunzipSync} from "node:zlib";
const ler=nome=>readFileSync(new URL("dados/"+nome,import.meta.url));
const serie=nome=>gunzipSync(ler("imagem/"+nome+".jsonl.gz")).toString().trim().split("\n").map(JSON.parse);
const tabela=nome=>ler(nome).toString().trim().split("\n").map(l=>l.split("\t"));
const indice=new Map(tabela("imagem/rgba/indice.tsv").map(l=>[l[0].split("-")[0],l]));
const frequencias=tabela("frequencias.tsv");
const final=JSON.parse(ler("final.json"));
function lerRGBA(h){
  assert(indice.has(h),h);
  const [nome,ref,n]=indice.get(h);
  const [w,a]=nome.split("-")[1].split(".")[0].split("x").map(Number);
  const bytes=gunzipSync(ler("imagem/rgba/"+(ref==="-"?nome:ref)));
  if(ref!=="-"){
    const delta=gunzipSync(ler("imagem/rgba/"+nome+".diff.gz"));
    assert.equal(delta.length,5*Number(n));
    for(let j=0;j<delta.length;j+=5)bytes[delta.readUInt32LE(j)]=delta[j+4];
  }
  assert.equal(bytes.length,w*a*4);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),h);
  return {bytes,w,a};
}
console.log(["serie","caso","quadro","sha256","acertos","tomadas","acertosRepintura","repinturas",
  "acertosFitas","fitas","sha256PrimeiraBase","pixels","canais","deltaMax","x","y","rgbaBase","rgbaCandidata"].join("\t"));
for(const [s,k,i,porte,h] of final.exclusivas){
  assert.equal(porte,"direita");
  const linhas=serie(s).filter(q=>(q.caso?.nome??q.caso)===k);
  const primeira=linhas.find(q=>q.tipo==="controle"&&q.tomada===1).hashes[i];
  const f=frequencias.find(l=>l[0]===s&&l[1]===k&&+l[2]===i&&l[3]===h);
  assert(f&&+f[4]===0&&+f[5]>=300&&f[6]===porte);
  const [ar=0,r=0,af=0,t=0]=final.repinturas.find(l=>l[0]===s&&l[1]===k&&l[2]===i&&l[3]===h)?.slice(4)??[];
  assert.equal(ar+af,0);
  const a=lerRGBA(primeira),b=lerRGBA(h);
  assert.deepEqual([a.w,a.a],[b.w,b.a]);
  let pixels=0,canais=0,delta=0,inicio=-1;
  for(let p=0;p<a.bytes.length;p+=4){
    if(a.bytes.readUInt32LE(p)===b.bytes.readUInt32LE(p))continue;
    if(inicio<0)inicio=p;
    pixels++;
    for(let j=p;j<p+4;j++)if(a.bytes[j]!==b.bytes[j]){
      canais++;
      delta=Math.max(delta,Math.abs(a.bytes[j]-b.bytes[j]));
    }
  }
  assert(pixels>0);
  const rgba=q=>Array.from(q.bytes.subarray(inicio,inicio+4)).join(",");
  console.log([s,k,i,h,f[4],f[5],ar,r,af,t,primeira,pixels,canais,delta,inicio/4%a.w,
    Math.floor(inicio/4/a.w),rgba(a),rgba(b)].join("\t"));
}
