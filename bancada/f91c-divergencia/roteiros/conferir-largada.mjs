import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";

const {def} = JSON.parse(readFileSync(new URL("../pistas.json", import.meta.url))).find(caso => caso.id === "cima1");
const quantas = 30, semente = 123456789;
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

async function abrir(dir, variante) {
  const modulo = arquivo => import(new URL("../" + dir + "/" + arquivo, import.meta.url));
  const {montarPista} = await modulo("blocos.js");
  const f = await modulo("fisica.js");
  const {default: Rapier} = await modulo("rapier2d-compat-0.14.0.es.js");
  await Rapier.init();
  const {pista, ok} = montarPista(def, {quantas});
  assert(ok);
  return def.checkpoints.map((ponto, checkpoint) => {
    const preparar = variante === "v29" ? f.criarMundo(Rapier, pista) : null;
    const grades = variante === "otimizada" ? f.prepararPista(pista) : preparar;
    const lugares = f.lugaresNoCheckpoint(pista, ponto, quantas, grades);
    const opcoes = {quantas, semente, lugares};
    const sim = preparar ? f.colocarBolinhas(preparar, opcoes) : f.criarSimulacao(Rapier, pista, opcoes);
    assert.equal(sim.bolinhas.length, quantas);
    assert.equal(sim.passos, 0);
    try {
      return {
        checkpoint, lugares, assinatura: f.assinatura(sim), snapshot: sha(sim.mundo.takeSnapshot()),
        bolinhas: sim.bolinhas.map(b => {
          const {x, y} = b.corpo.translation();
          return [b.id, b.x, b.y, b.ax, b.ay, b.g, b.ag, x, y];
        }),
      };
    } finally {
      f.liberar(sim);
    }
  });
}
for (const [a,b,variante] of [["a","b","v29"],["c","d","otimizada"]]) {
  const base = await abrir(a);
  const candidata = await abrir(b, variante);
  assert.deepEqual(base, candidata);
  console.log(JSON.stringify({variante, quadros:base.map(({checkpoint, lugares, assinatura, snapshot}) =>
    ({checkpoint, bolinhas:lugares.length, lugaresSha:sha(JSON.stringify(lugares)), assinatura, snapshot}))}));
}
