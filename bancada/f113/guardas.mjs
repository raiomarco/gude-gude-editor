import assert from "node:assert/strict";
import { resolve } from "node:path";
const B = await import(resolve("opt/blocos.js"));
const R = await import(resolve("opt/raster.js"));
const pista={nome:"Exemplo", tema:"classico", blocos:[{tipo:"reta",params:{}}]};
assert.equal(typeof B.chaveDaMontagem(pista),"string");
for (const v of [new Map(),new Set(),-0,Infinity,NaN]) {
  pista.blocos[0].params.v = v;
  assert.equal(B.chaveDaMontagem(pista),null);
}
const blocos=[{id:1},{id:2},{id:3}], ponta={p:[1,2],t:0};
assert.deepEqual(B.ligarPontas(blocos,new Map([[1,{saidas:[null,{},ponta]}],[2,{entradas:[{},null,ponta]}]])),[[1,2,2,2]]);
let criadas=0;
globalThis.OffscreenCanvas=class { getContext(){return null;} };
const documento={createElement(){criadas++;return {getContext:()=>null};}};
assert.equal(R.usaRasterDeCobertura(undefined),false);
for(let i=0;i<2;i++) assert.equal(R.usaRasterDeCobertura(documento),false);
assert.equal(criadas,1);
R.esquecerRasterDeCobertura();
assert.equal(R.usaRasterDeCobertura(documento),false);
assert.equal(criadas,2);
console.log("OK montagem, pontas incompletas, sonda sem documento e reteste");
