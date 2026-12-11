import assert from "node:assert/strict";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { definicaoDaPista } from "./bancada/pista.mjs";
const [raiz,id] = process.argv.slice(2);
const imp = f => import(pathToFileURL(join(resolve(raiz),f)).href);
const F = await imp("fisica.js"), B = await imp("blocos.js");
const { default:R } = await imp("rapier2d-compat-0.14.0.es.js");
await R.init();
assert(globalThis.gc);
const pista = B.montarPista(definicaoDaPista(B,id),{quantas:1000}).pista;
F.prepararPista(pista);
globalThis.gc();
const inicial = process.memoryUsage();
const capturar = R.World.prototype.takeSnapshot;
const criar = F.criarSimulacaoDoTeste ?? F.criarSimulacao;
let bytes=0, capturas=0, pico = inicial.rss, picoBack = inicial.arrayBuffers;
R.World.prototype.takeSnapshot = function () {
  capturas++;
  const resultado = capturar.call(this);
  bytes = resultado.byteLength;
  return resultado;
};
for (let i=0;i<30;i++) {
  const sim = criar(R,pista,{quantas:1000,semente:123456789+i});
  const atual=process.memoryUsage();
  pico=Math.max(pico,atual.rss);
  picoBack=Math.max(picoBack,atual.arrayBuffers);
  F.liberar(sim);
}
globalThis.gc();
const retido = process.memoryUsage();
F.limparMundoVazioDoTeste?.();
globalThis.gc();
const liberado = process.memoryUsage();
console.log(JSON.stringify({raiz,id,bolinhas:1000,rodadas:30,bytes,capturas,inicial,retido,liberado,picoObservado:pico,picoBack,
  picoSistema:process.resourceUsage().maxRSS * 1024}));
