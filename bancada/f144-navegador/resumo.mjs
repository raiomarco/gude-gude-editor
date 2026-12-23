// Resumo da F144 no navegador. uso: node resumo.mjs [pasta=dados]
// Em cada bloco, a média das 2 tomadas de cada versão (cada tomada já é a mediana dos sítios); a tabela traz a mediana dos blocos e a faixa das
// diferenças. Ruído = |1ª − 2ª| da mesma versão no mesmo bloco. «cai»/«sobe» = a mediana passa do ruído E todos os blocos apontam para o mesmo lado.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ordemDoBloco } from "./tempo.mjs";
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }, f = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
function celula(blocos, k, de, para) {
  const m = blocos.map((b) => Object.fromEntries([de, para].map((l) => { const x = b.filter((t) => t.lado === l).map((t) => t.res[k]); return [l, { media: (x[0] + x[1]) / 2, ruido: Math.abs(x[0] - x[1]) }]; })));
  const d = m.map((x) => x[para].media - x[de].media), ruido = med(m.flatMap((x) => [x[de].ruido, x[para].ruido])), dif = med(d), real = Math.abs(dif) > ruido && (d.every((x) => x > 0) || d.every((x) => x < 0));
  return `${med(m.map((x) => x[de].media)).toFixed(1)} → ${med(m.map((x) => x[para].media)).toFixed(1)}; ${f(dif)} [${f(Math.min(...d))}..${f(Math.max(...d))}], ruído ${ruido.toFixed(1)}${real ? (dif < 0 ? " **cai**" : " **sobe**") : ""}`;
}
const pasta = path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url)));
const linhas = readdirSync(pasta).filter((a) => a.endsWith(".jsonl")).flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)));
for (const [caso, t] of Map.groupBy(linhas.filter((l) => l.tipo === "tomada" && l.res), (l) => [l.pista, l.motor, l.cpu + "x"].join(" "))) {
  const blocos = [...Map.groupBy(t, (l) => l.bloco).values()];
  for (const b of blocos) assert.deepEqual(b.map((x) => x.tomada), ordemDoBloco(b[0].bloco), "ordem do bloco em " + caso);
  assert.equal(new Set(t.map((x) => x.chrome + x.renderer)).size, 1, "Chrome ou placa mudou em " + caso);
  console.log(`\n### ${caso}: ${blocos.length} bloco(s)\n\n| Medida | P → C | V → C |\n|---|---|---|`);
  for (const k of Object.keys(t[0].res)) console.log(`| ${k} | ${celula(blocos, k, "P", "C")} | ${celula(blocos, k, "V", "C")} |`);
}
for (const l of linhas.filter((x) => x.tipo === "caso")) console.log(`\nImagem ${l.pista} ${l.motor}${l.controle ? " (controle)" : ""}: ${l.resultado}; ${l.fotos} fotos por tomada, tomadas ${JSON.stringify(l.tomadas)}; imagem fora: ${JSON.stringify(l.imagemFora)}; análise fora: ${JSON.stringify(l.analiseFora)}; base instável: ${l.baseInstavel.join(", ") || "nenhuma"}`);
const fora = path.join(pasta, "descartados"), d = existsSync(fora) ? readdirSync(fora).filter((a) => a.endsWith(".carga.json")).map((a) => JSON.parse(readFileSync(path.join(fora, a), "utf8"))) : [];
if (d.length) console.log("\nDescartados: " + d.map((x) => `${x.unidade} (${x.motivo})`).join("; "));
