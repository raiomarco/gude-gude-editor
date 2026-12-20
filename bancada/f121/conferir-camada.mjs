import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const ler = nome => readFileSync(new URL("dados/"+nome,import.meta.url),"utf8").trim().split("\n");
const pistas = new Map(ler("pistas.tsv").map(l=>{
  const [id,ok,n]=l.split("\t");
  assert.equal(ok,"true");
  return [id,+n];
}));
assert.equal(pistas.size,24);
const dados=ler("camadas.jsonl").map(JSON.parse);
assert.equal(dados.length,2*pistas.size);
const resultado={pares:0,comPedras:0,bytes:0,diferencas:[]};
for(const perfil of ["rtx","sw"]) for(const [id,n] of pistas){
  const d=dados.find(q=>q.id===id&&q.perfil===perfil);
  assert(d,id);
  assert.equal(d.versao,"159.0.8154.6");
  assert.equal(d.canvas,perfil==="rtx"?"enabled":"disabled_software");
  assert.equal(d.raster,d.canvas);
  assert.match(d.renderer,perfil==="rtx"?/NVIDIA, Vulkan.*RTX 4090/:/SwiftShader/);
  assert.equal(d.pedras,n);
  assert.deepEqual(d.tempos.map(t=>t.modo),["base","segunda","direita"]);
  assert.equal(d.hashes.length,3);
  assert.equal(d.diferencas.length,3);
  const {width:w,height:h}=d.tempos[0];
  assert(w*h>0&&d.bytes===4*w*h);
  for(const t of d.tempos)assert(t.width===w&&t.height===h);
  for(const h of d.hashes)assert.match(h,/^[a-f0-9]{64}$/);
  if(d.diferencas.some(q=>q.pixels!==0||q.primeiro!==null)||new Set(d.hashes).size!==1)
    resultado.diferencas.push({perfil,id,hashes:d.hashes,diferencas:d.diferencas});
  resultado.pares++;
  if(n>0)resultado.comPedras++;
  resultado.bytes+=d.bytes;
}
console.log(JSON.stringify(resultado));
if(resultado.diferencas.length)process.exitCode=1;
