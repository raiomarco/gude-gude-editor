import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const raiz = process.argv[2];
const B = await import(pathToFileURL(join(raiz, "base/blocos.js")));
const definicao = JSON.parse(readFileSync(join(raiz, "bancada295/bancada/pistas-teste/portal-e-encontro.json"), "utf8"));
definicao.nome = "Portal em S e bumper espelho";
definicao.jogo = "2.95";
definicao.blocos = definicao.blocos.filter(b => b.id !== 2 && b.id !== 7);
const azul = definicao.blocos.find(b => b.id === 3);
azul.x = 400;
azul.params.corredor = 160;
const reta = definicao.blocos.find(b => b.id === 5);
reta.params.comprimento = 900;
for (const [i, id] of [9, 10, 11].entries()) {
  const trecho = B.blocoNovo("reta", id, 3000 + 500 * i, 2000, 0);
  trecho.params.comprimento = 500;
  trecho.params.corredor = 480;
  definicao.blocos.push(trecho);
}
definicao.blocos.push(B.blocoNovo("bumper", 8, 3500, 2000, 0));
const a = B.montarPista(structuredClone(definicao), { quantas: 1000 });
assert(a.ok, JSON.stringify(a.erros));
writeFileSync(join(raiz, "portal-bumper-v295.json"), JSON.stringify(definicao));
