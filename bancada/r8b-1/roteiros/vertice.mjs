import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const t=process.argv[2];
const p=[[-19.999999999999982,0],[480,307],[480,-307]],q=[[20,0],[-480,307],[-480,-307]];
const pista={zonas:[{poligono:p},{poligono:q}]};
const a={zonas:[0,1]},b={zonas:[1,2]};
for (const id of ['base','11','1122','11b','11b22']) {
  const texto=readFileSync(t+"/"+id+"/blocos.js","utf8").replaceAll('from "./','from "file://'+t+'/'+id+'/');
  const arq=t+"/vertice-"+id+".mjs";
  writeFileSync(arq,texto+'\nexport { formasSeTocam,fundoDoEncontro };\n');
  const B=await import(arq),encolhidas=[];
  const toca=B.formasSeTocam(pista,a,b,encolhidas);
  const fundo=B.fundoDoEncontro(p,q);
  const distancia=id==='base'?null:encolhidas[0].caixa.x1-encolhidas[1].caixa.x2;
  console.log(JSON.stringify({id,toca,fundo,distancia,p,q}));
  assert(fundo>B.FOLGA_DO_ENCOSTO);
  if(id!=='base')assert(distancia>0 && distancia<2e-14);
  assert.equal(toca,!['11','1122'].includes(id));
}
