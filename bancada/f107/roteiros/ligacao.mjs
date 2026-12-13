import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { pistas } from "./pistas.mjs";
const t = process.argv[2];
const B = await import(t+"/base/blocos.js");
const sha = x=>createHash("sha256").update(x).digest("hex");
async function abrir(lado) {
  const original=readFileSync(t+"/"+lado+"/codigo.js","utf8");
  const fonte=original.replace("const modosDaOrdem = (blocos) =>", "let forcar; export function modo(m) {forcar=m;}\nconst modosDaOrdem = (blocos) => forcar != null ? [forcar] :");
  assert.notEqual(fonte,original);
  const arq=t+"/tmp/"+lado+".mjs";
  writeFileSync(arq,fonte.replaceAll('from "./','from "../'+lado+'/')+'\nexport {ordemDosBlocos9};\n');
  return import(arq);
}
const a=await abrir("base"), b=await abrir("codificar");
let total=0, bytes=0;
const defs=pistas(B);
for (const def of defs) {
  const con=def.blocos.map(q=>B.conexoesDoBloco(q));
  for (const modo of [null,0,1,2,3]) {
    a.modo(modo); b.modo(modo);
    if (modo!=null) assert.deepEqual(b.ordemDosBlocos9(def.blocos,con,modo),a.ordemDosBlocos9(def.blocos,con,modo));
    for (const jogo of ["2.9","2.95"]) {
      const gerar = modulo => modulo.codificar({...def,jogo},"Bancada",modo==null?{}:{so:"formato9"});
      const x=gerar(a), y=gerar(b);
      assert.deepEqual(Buffer.from(y),Buffer.from(x));
      const ler=(mod,s)=>Buffer.from(JSON.stringify(mod.decodificar(s)));
      const leitura=ler(a,x);
      assert.deepEqual(ler(b,y),leitura);
      console.log(JSON.stringify({pista:def.nome,pecas:def.blocos.length,jogo,modo:modo??"auto",bytes:Buffer.byteLength(x),codigo:sha(x),leitura:sha(leitura)}));
      total++; bytes+=Buffer.byteLength(x);
    }
  }
}
let seed=107, n=0;
const aleatorio = m => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0) % m);
const origem=defs[1].blocos;
for(let caso=0;caso<1000;caso++) {
  const blocos=Array.from({length:2+aleatorio(25)},(_,i)=>{
    const b={...origem[aleatorio(origem.length)],id:i+1};
    if (aleatorio(10)<3) {b.x+=aleatorio(4)+0.125;b.y-=aleatorio(3);}
    return b;
  });
  const con=blocos.map(q=>B.conexoesDoBloco(q));
  for(const modo of [0,1,2,3]) {
    assert.deepEqual(b.ordemDosBlocos9(blocos,con,modo),a.ordemDosBlocos9(blocos,con,modo));
    n++;
  }
}
console.log(JSON.stringify({codigosELeituras:total,bytes,ordensExtras:n}));
