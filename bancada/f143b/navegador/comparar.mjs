// F143b: a conta comum do resumo e da decisão. Em cada bloco, a média das 2 tomadas de cada braço; a diferença é a mediana dos blocos.
// Ruído = |1ª − 2ª| do mesmo braço no mesmo bloco (mediana dos dois braços). «real» = passa do ruído E todos os blocos apontam para o mesmo lado.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { ordemDoBloco } from "./tempo.mjs";
export const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const ler = (pasta) => readdirSync(pasta).filter((a) => a.endsWith(".jsonl")).flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((l) => ({ arq: a, ...JSON.parse(l) })));
export const chave = (l) => [l.pista, l.modo, l.largada, l.motor, l.cpu + "x", l.bolinhas, "espera " + l.espera, l.segundos + " s"].join(" ");
// Map de caso → blocos (cada bloco com as tomadas na ordem)
export function casosDeTempo(linhas) {
  const casos = new Map();
  for (const [caso, t] of Map.groupBy(linhas.filter((l) => l.tipo === "tomada" && l.res), chave)) {
    const blocos = [...Map.groupBy(t, (l) => l.bracos + l.bloco).values()];
    for (const b of blocos) assert.deepEqual(b.map((x) => x.tomada), ordemDoBloco(b[0].bloco, b[0].bracos), "ordem do bloco em " + caso);
    assert.equal(new Set(t.map((x) => x.chrome + x.renderer)).size, 1, "Chrome ou placa mudou em " + caso);
    casos.set(caso, blocos);
  }
  return casos;
}
export function comparar(blocos, medida, de, para) {
  const m = blocos.map((b) => Object.fromEntries([de, para].map((l) => { const x = b.filter((t) => t.lado === l).map((t) => t.res[medida]); return [l, x.length !== 2 || x.some((v) => v === null || v === undefined) ? null : { media: (x[0] + x[1]) / 2, ruido: Math.abs(x[0] - x[1]) }]; }))).filter((x) => x[de] && x[para]);
  if (!m.length) return null;
  const d = m.map((x) => x[para].media - x[de].media), ruido = med(m.flatMap((x) => [x[de].ruido, x[para].ruido])), dif = med(d), real = Math.abs(dif) > ruido && (d.every((x) => x > 0) || d.every((x) => x < 0));
  // (com um bloco apontando para o outro lado, nenhum bloco a mais faz a regra valer)
  return { n: m.length, de: med(m.map((x) => x[de].media)), para: med(m.map((x) => x[para].media)), dif, min: Math.min(...d), max: Math.max(...d), ruido, real, cai: real && dif < 0, sobe: real && dif > 0, nuncaCai: d.some((x) => x >= 0), nuncaSobe: d.some((x) => x <= 0) };
}
