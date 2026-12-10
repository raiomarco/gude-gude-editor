import assert from "node:assert/strict";
import {readFileSync, writeFileSync} from "node:fs";
for (const dir of ["c","d","e","f"]) {
  const pasta = new URL("../" + dir + "/", import.meta.url);
  const codigo = readFileSync(new URL("teste-worker.js", pasta), "utf8");
  const alvo = "acao, rodada: pedido.rodada, revisao, passos, tempo, tempoDaLargada, largou,";
  assert(codigo.includes(alvo));
  writeFileSync(new URL("teste-worker-prova.js", pasta), codigo.replace(alvo, alvo + `
    assinaturaDaProva: assinatura(sim), estadoDaProva: [sim.passos, ...sim.bolinhas.flatMap(b => [b.id, b.x, b.y])],`));
}
