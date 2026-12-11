import R from "./base/rapier2d-compat-0.14.0.es.js";
import * as F from "./base/fisica.js";
import * as B from "./base/blocos.js";
import { montarPistaDaBancada } from "./bancada/pista.mjs";
import { isDeepStrictEqual } from "node:util";
await R.init();
const redondo = (n) => Math.round(n * 1000) / 1000;
for (const id of process.argv.slice(2)) {
  const pista = montarPistaDaBancada(B, id);
  const origem = F.criarMundo(R, pista);
  const inicio = performance.now();
  const bytes = origem.mundo.takeSnapshot();
  const salvarMs = performance.now() - inicio;
  for (let r = 0; r < 2; r++) {
    const opcoes = { quantas: 1000, semente: 123456789 + r };
    const a = F.criarSimulacao(R, pista, opcoes);
    const b = F.criarMundo(R, pista);
    b.mundo.free();
    const t = performance.now();
    const mundo = b.mundo = R.World.restoreSnapshot(bytes);
    for (const p of [...b.pecas, ...b.caixas]) p.colisor = mundo.getCollider(p.colisor.handle);
    for (const p of [...b.rotores, ...b.portas]) p.corpo = mundo.getRigidBody(p.corpo.handle);
    if (b.porteira) b.porteira = mundo.getCollider(b.porteira.handle);
    const restaurarMs = performance.now() - t;
    const mesmosBytes = Buffer.compare(bytes, mundo.takeSnapshot()) === 0;
    F.colocarBolinhas(b, opcoes);
    for (let passo = 0; passo <= 300; passo++) {
      const iguais = a.bolinhas.every((p, i) => {
        const q = b.bolinhas[i];
        return ["x","y","ax","ay","g","ag","viva","chegou"].every(k => Object.is(p[k], q[k])) &&
          (!p.viva || isDeepStrictEqual(p.corpo.linvel(), q.corpo.linvel()));
      });
      if (!iguais) {
        console.log(JSON.stringify({id, rodada:r, passo, mesmosBytes, assinaturaA:F.assinatura(a), assinaturaB:F.assinatura(b)}));
        process.exit(1);
      }
      if (passo === 0) { F.largar(a); F.largar(b); }
      if (passo < 300) { F.passo(a); F.passo(b); }
    }
    console.log(JSON.stringify({ id, rodada:r, passos:300, memoria:bytes.byteLength, fixos:origem.pecas.length, mesmosBytes,
      salvarMs:redondo(salvarMs), restaurarMs:redondo(restaurarMs), assinatura:F.assinatura(a) }));
    F.liberar(a);
    F.liberar(b);
  }
  F.liberar(origem);
}
