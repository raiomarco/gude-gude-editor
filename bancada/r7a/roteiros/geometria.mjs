import assert from "node:assert/strict";
import {performance} from "node:perf_hooks";
import {writeFileSync} from "node:fs";
const t = process.argv[2];
const {defs,B,ler} = await import(t + "/comum.mjs");
const mods = await Promise.all(["pr","pr","codificar"].map(async (id,i) => {
  const arquivo = t+"/tmp/geo"+i+".mjs";
  writeFileSync(arquivo, ler(id,"codigo").replaceAll('from "./','from "../'+id+'/')+
    "\nexport {cascasDosBlocos,paresQueSeEncostam};\n");
  return import(arquivo);
}));
const med = x => x.toSorted((a,b)=>a-b)[Math.floor(x.length/2)];
for (const nome of ["ligacao","funis","tudo-caro","cima4","cima3"]) {
  const bs = defs[nome].blocos;
  const blocos = B.emSequencia(bs) ? B.encadear(bs) : bs;
  const operar = m => {
    const cascas = m.cascasDosBlocos(blocos);
    return {cascas,pares:m.paresQueSeEncostam(cascas)};
  };
  const esperado = operar(mods[0]);
  const n = nome === "cima3" ? 16 : 3;
  const linhas = [];
  for (let rodada=-3; rodada<15; rodada++) {
    const ordem = [0,1,2].map(i=>(i+rodada+3)%3);
    if (rodada%2) ordem.reverse();
    const ms = [];
    for (const i of ordem) {
      const inicio = performance.now();
      let resultado;
      for (let k=0; k<n; k++) resultado = operar(mods[i]);
      ms[i] = (performance.now()-inicio)/n;
      assert.deepEqual(resultado,esperado);
    }
    console.log(JSON.stringify({nome,rodada,n,ordem,ms}));
    if (rodada>=0) linhas.push(ms);
  }
  const ruido = med(linhas.map(([a,b])=>200*Math.abs(a-b)/(a+b)));
  const ganhos = linhas.map(([a,b,c])=>100*(1-2*c/(a+b)));
  console.error(JSON.stringify({nome,antes:med(linhas.map(([a,b])=>(a+b)/2)),depois:med(linhas.map(x=>x[2])),
    ganho:med(ganhos),ruido,acima:ganhos.filter(g=>g>ruido).length}));
}
