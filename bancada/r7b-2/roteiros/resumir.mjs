import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const dados = readFileSync(process.argv[2], "utf8").trim().split("\n").map(JSON.parse);
const arred = x => +x.toFixed(2);
function med(x) {
  const v = x.toSorted((a,b) => a-b);
  return (v[Math.floor(v.length/2)] + v[Math.floor((v.length-1)/2)]) / 2;
}
const grupos = Object.groupBy(dados, x => x.etapa + "/" + x.nome);
const parcial = process.argv[3] === "--parcial";
if (!parcial) assert.equal(Object.keys(grupos).length, 11);
for (const [caso, linhas] of Object.entries(grupos)) {
  assert(linhas.length <= 15);
  assert.deepEqual(linhas.map(d => d.rodada), Array.from({length: parcial ? linhas.length : 15}, (_, i) => i-3));
  const amostras = linhas.flatMap(d => d.ambiente.flatMap(x => [x.antes, x.depois]));
  assert(amostras.every(x => x.load1 < 10 && x.kHz > 0));
  const ms = linhas.filter(d => d.rodada >= 0).map(d => d.ms);
  if (!ms.length) continue;
  const controle = ms.map(([a,b]) => (a+b)/2);
  const ruido = med(ms.map(([a,b],i) => 100*Math.abs(a-b)/controle[i]));
  const ganhos = ms.map(([, , c],i) => 100*(1-c/controle[i]));
  const faixa = valores => [Math.min(...valores), med(valores), Math.max(...valores)].map(arred);
  console.log(JSON.stringify({caso, base: arred(med(controle)), porte: arred(med(ms.map(x => x[2]))),
    ganho: arred(med(ganhos)), AA: arred(ruido), acima: ganhos.filter(g => g > ruido).length,
    rodadas: ms.length, load1: faixa(amostras.map(x => x.load1)), MHz: faixa(amostras.map(x => x.kHz/1000))}));
}
