// Resumo da F143 no navegador. uso: node resumo.mjs [pasta=dados]
// Tempo: em cada bloco, a média das 2 tomadas de cada versão; a tabela traz a mediana dos blocos e a faixa das diferenças. Ruído = |1ª − 2ª| da mesma
// versão no mesmo bloco (mediana de P e C). «acima do ruído» = a mediana da diferença passa do ruído E todos os blocos apontam para o mesmo lado.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { ordemDoBloco } from "./tempo.mjs";
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function comparar(blocos, medida, de, para) {
  const m = blocos.map((b) => Object.fromEntries(["V", "P", "C"].map((l) => { const x = b.filter((t) => t.lado === l).map((t) => t.res[medida]); return [l, x.some((v) => v === null) ? null : { media: (x[0] + x[1]) / 2, ruido: Math.abs(x[0] - x[1]) }]; })));
  if (m.some((x) => !x[de] || !x[para])) return null;
  const d = m.map((x) => x[para].media - x[de].media), ruido = med(m.flatMap((x) => [x[de].ruido, x[para].ruido])), dif = med(d);
  return { de: med(m.map((x) => x[de].media)), para: med(m.map((x) => x[para].media)), dif, min: Math.min(...d), max: Math.max(...d), ruido, real: Math.abs(dif) > ruido && (d.every((x) => x > 0) || d.every((x) => x < 0)) };
}
const f = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
const celula = (c) => (c ? `${c.de.toFixed(1)} → ${c.para.toFixed(1)}; ${f(c.dif)} [${f(c.min)}..${f(c.max)}], ruído ${c.ruido.toFixed(1)}${c.real ? (c.dif < 0 ? " **cai**" : " **sobe**") : ""}` : "sem dado");
function principal(pasta) {
  const linhas = readdirSync(pasta).filter((a) => a.endsWith(".jsonl")).flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((l) => ({ arq: a, ...JSON.parse(l) })));
  const grupos = Map.groupBy(linhas.filter((l) => l.tipo === "tomada" && l.res), (l) => [l.pista, l.modo, l.largada, l.motor, l.cpu + "x"].join(" "));
  for (const [caso, t] of grupos) {
    const blocos = [...Map.groupBy(t, (l) => l.bloco).values()];
    for (const b of blocos) assert.deepEqual(b.map((x) => x.tomada), ordemDoBloco(b[0].bloco), "ordem do bloco em " + caso);
    assert.equal(new Set(t.map((x) => x.chrome + x.renderer)).size, 1, "Chrome ou placa mudou em " + caso);
    console.log(`\n### ${caso}: ${blocos.length} blocos${t[0].ensaio ? " (ENSAIO)" : ""}\n\n| Medida | P → C | V → C |\n|---|---|---|`);
    for (const k of Object.keys(t[0].res)) console.log(`| ${k} | ${celula(comparar(blocos, k, "P", "C"))} | ${celula(comparar(blocos, k, "V", "C"))} |`);
    const clique = comparar(blocos, "clique até o 1º quadro (ms)", "P", "C"), pior = ["intervalo p95 (ms)", "maior intervalo (ms)"].filter((k) => { const c = comparar(blocos, k, "P", "C"); return c.real && c.dif > 0; });
    const junto = ["intervalo mediano (ms)", "quadros acima de 33 ms", "quadros acima de 50 ms"].filter((k) => { const c = comparar(blocos, k, "P", "C"); return c.real && c.dif > 0; });
    console.log(`\nClique P → C: ${clique.real ? (clique.dif < 0 ? "cai acima do ruído" : "SOBE") : "dentro do ruído"}. Começo da corrida: ${pior.length ? "PIORA em " + pior.join(" e ") : "p95 e maior intervalo sem piora acima do ruído"}.${junto.length ? " ATENÇÃO, sobe também: " + junto.join(", ") + "." : ""}`);
  }
  const img = Map.groupBy(linhas.filter((l) => l.tipo === "tomada" && l.caso && !l.arq.startsWith("controle") && !l.arq.includes("controle")), (l) => [l.caso, l.motor, "DPR " + l.dpr].join(" "));
  if (img.size) console.log("\n### Imagem\n\n| Caso | Quadros | Tomadas P / C | Base instável em | Hash da C que a P não deu | Física ou câmera diferente |\n|---|---|---|---|---|---|");
  for (const [caso, t] of img) {
    const p = t.filter((x) => x.lado === "P"), c = t.filter((x) => x.lado === "C"); if (!p.length) { console.log(`| ${caso} | sem tomada da P | | | | |`); continue; }
    const conj = p[0].quadros.map((_, i) => new Set(p.map((x) => x.quadros[i].hash))), ref = p[0].quadros;
    const fora = new Set(), fis = new Set(); for (const x of t) x.quadros.forEach((q, i) => { if (x.lado === "C" && !conj[i].has(q.hash)) fora.add(q.q); if (q.estado !== ref[i].estado || JSON.stringify(q.cam) !== JSON.stringify(ref[i].cam)) fis.add(q.q); });
    console.log(`| ${caso} | ${ref.length} | ${p.length} / ${c.length} | ${conj.filter((s) => s.size > 1).length} | ${[...fora].join(", ") || "nenhum"} | ${[...fis].join(", ") || "nenhum"} |`);
  }
  for (const l of linhas.filter((x) => x.tipo === "caso" && x.resultado.startsWith("CONTROLE"))) console.log(`Controle ${l.caso} ${l.motor} DPR ${l.dpr}: ${l.resultado}; quadros acusados Z ${l.fora.Z?.length || 0}, X ${l.fora.X?.length || 0}`);
  for (const l of linhas.filter((x) => x.tipo === "pagina")) console.log(`Página: ${l.gesto} na fatia ${l.alvo}, ${l.pista} ${l.modo} ${l.motor} ${l.cpu}x: ${l.problemas.join("; ") || "OK"} (antigas: ${l.antigas.join(", ")})`);
  const fora = path.join(pasta, "descartados"), d = existsSync(fora) ? readdirSync(fora).filter((a) => a.endsWith(".carga.json")).map((a) => JSON.parse(readFileSync(path.join(fora, a), "utf8"))) : [];
  if (d.length) console.log("\nDescartados: " + d.map((x) => `${x.unidade} (${x.motivo})`).join("; "));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url))));
