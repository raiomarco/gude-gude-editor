// Uma imagem sem perdas e diferenças de canais por índice, para reconstruir
// as variantes sem repetir vários MB da mesma cena. Índices começam em zero.
import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {deflateSync,inflateSync} from "node:zlib";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const prefixo="bancada/a201/dados/";
const nomes=readdirSync(".gude-a201").filter(f=>f.endsWith(".rgba")).sort();
const ler=f=>readFileSync(".gude-a201/"+f);
const hash=b=>createHash("sha256").update(b).digest("hex");
const base=ler(nomes[0]);
assert.equal(base.length,1280*800*4);
const arquivo=prefixo+"cima1-rtx.rgba.z";
writeFileSync(arquivo,deflateSync(base));
const variantes=[];
for(const nome of nomes){
  const bytes=ler(nome),copia=inflateSync(readFileSync(arquivo));
  const pixels=new Set(),delta=[];
  let maximo=0;
  for(let i=0;i<bytes.length;i++)if(bytes[i]!==base[i]){
    pixels.add(i>>2);
    maximo=Math.max(maximo,Math.abs(bytes[i]-base[i]));
    delta.push([i,bytes[i]]);
  }
  for(const [i,v] of delta)copia[i]=v;
  assert.equal(nome,"gude-"+hash(copia)+".rgba");
  variantes.push({sha256:hash(copia),pixels:pixels.size,maximo,delta});
}
writeFileSync(prefixo+"cima1-rtx.jsonl",variantes.map(v=>JSON.stringify(v)).join("\n")+"\n");
console.log(variantes.length,"variantes, maior diferença contra a primeira",Math.max(...variantes.map(v=>v.pixels)),"pixels");
