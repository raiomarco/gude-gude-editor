import { parentPort, workerData } from "node:worker_threads";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { conferirEstado, vetorDoPasso } from "./estado-f93.mjs";
const alvo = (f) => pathToFileURL(join(workerData.raiz,f)).href;
const F = await import(alvo("fisica.js"));
const { default:R } = await import(alvo("rapier2d-compat-0.14.0.es.js"));
let capturas=0, restauros=0;
const capturar=R.World.prototype.takeSnapshot, restaurar=R.World.restoreSnapshot;
R.World.prototype.takeSnapshot = function () { capturas++; return capturar.call(this); };
R.World.restoreSnapshot = function (bytes) { restauros++; return restaurar.call(this,bytes); };
let esperado;
globalThis.self = globalThis;
globalThis.postMessage = (m) => {
  if (m.acao === "iniciou") return;
  if (m.acao !== "passo" || m.passos === 300) parentPort.postMessage({...m,numeros:null, provas:{ capturas,restauros }});
};
globalThis.f93Estado = (sim, fase) => {
  if (fase === "acao") return;
  conferirEstado(F,sim,vetorDoPasso(esperado,sim.passos),true);
};
let fonte = readFileSync(new URL(alvo("teste-worker.js")), "utf8");
fonte = fonte.replace(/from "\.\/fisica\.js"/, 'from '+ JSON.stringify(alvo("fisica.js")))
  .replace(/import\("\.\/rapier2d-compat-0.14.0.es.js"\)/, 'import('+JSON.stringify(alvo("rapier2d-compat-0.14.0.es.js"))+')');
const alvoRetrato = "  const tamanho = 7 * sim.bolinhas.length";
if (!fonte.includes(alvoRetrato)) throw Error("Sonda do retrato ausente");
fonte = fonte.replace(alvoRetrato, "  globalThis.f93Estado(sim, acao);\n" + alvoRetrato);
await import("data:text/javascript;base64," + Buffer.from(fonte).toString("base64"));
parentPort.on("message", data => {
  if (data.acao === "f93-referencia") { esperado = data.esperado; return; }
  self.onmessage({data});
});
