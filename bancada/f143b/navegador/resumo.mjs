// Resumo da F143b no navegador. uso: node resumo.mjs [pasta=dados]        A decisão sai do decidir.mjs; as contas são do comparar.mjs.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { casosDeTempo, comparar, ler } from "./comparar.mjs";
const f = (x, c = 1) => (x > 0 ? "+" : "") + x.toFixed(c);
const celula = (c) => { if (!c) return "sem dado"; const k = Math.abs(c.de) < 10 ? 2 : 1; return `${c.de.toFixed(k)} → ${c.para.toFixed(k)}; ${f(c.dif, k)} [${f(c.min, k)}..${f(c.max, k)}], ruído ${c.ruido.toFixed(k)}${c.real ? (c.dif < 0 ? " **cai**" : " **sobe**") : ""}`; };
function principal(pasta) {
  const linhas = ler(pasta);
  for (const [caso, blocos] of casosDeTempo(linhas)) {
    const bracos = blocos[0][0].bracos, pares = [["P", "D"], ["P", "E"], ["E", "D"], ["P", "C"]].filter((p) => p.every((l) => bracos.includes(l)));
    console.log(`\n### ${caso}: ${blocos.length} blocos${blocos[0][0].ensaio ? " (ENSAIO)" : ""}\n\n| Medida | ${pares.map((p) => p.join(" → ")).join(" | ")} |\n|---|${"---|".repeat(pares.length)}`);
    for (const k of Object.keys(blocos[0][0].res)) console.log(`| ${k} | ${pares.map(([a, b]) => celula(comparar(blocos, k, a, b))).join(" | ")} |`);
    const pausas = blocos.flat().filter((t) => t.pausaria); if (pausas.length) console.log(`\nATENÇÃO: o Testar teria pausado por lentidão em ${pausas.map((t) => t.lado + t.bloco).join(", ")}.`);
  }
  const img = Map.groupBy(linhas.filter((l) => l.tipo === "tomada" && l.caso && !l.arq.startsWith("controle") && !l.arq.includes("controle")), (l) => [l.caso, l.motor, "DPR " + l.dpr].join(" "));
  if (img.size) console.log("\n### Imagem\n\n| Caso | Quadros | Tomadas P / candidatas | Base instável em | Hash da candidata que a P não deu | Física ou câmera diferente |\n|---|---|---|---|---|---|");
  for (const [caso, t] of img) {
    const p = t.filter((x) => x.lado === "P"), c = t.filter((x) => "CDEN".includes(x.lado)); if (!p.length) { console.log(`| ${caso} | sem tomada da P | | | | |`); continue; }
    const conj = p[0].quadros.map((_, i) => new Set(p.map((x) => x.quadros[i].hash))), ref = p[0].quadros;
    const fora = new Set(), fis = new Set(); for (const x of t) x.quadros.forEach((q, i) => { if ("CDEN".includes(x.lado) && !conj[i].has(q.hash)) fora.add(x.lado + q.q); if (q.estado !== ref[i].estado || JSON.stringify(q.cam) !== JSON.stringify(ref[i].cam)) fis.add(x.lado + q.q); });
    console.log(`| ${caso} | ${ref.length} | ${p.length} / ${c.length} | ${conj.filter((s) => s.size > 1).length} | ${[...fora].join(", ") || "nenhum"} | ${[...fis].join(", ") || "nenhum"} |`);
  }
  for (const l of linhas.filter((x) => x.tipo === "caso" && x.resultado.startsWith("CONTROLE"))) console.log(`Controle ${l.caso} ${l.motor} DPR ${l.dpr}: ${l.resultado}; quadros acusados Z ${l.fora.Z?.length || 0}, X ${l.fora.X?.length || 0}`);
  for (const l of linhas.filter((x) => x.tipo === "pagina")) console.log(`Página ${l.lado}: ${l.gesto} no alvo ${l.alvo}, ${l.pista} ${l.modo} ${l.motor} ${l.cpu}x: ${l.problemas.join("; ") || (l.trocas[0]?.parcial ? "OK" : "OK, mas a grade já estava cheia")} (antigas: ${l.antigas.join(", ")})`);
  const fora = path.join(pasta, "descartados"), d = existsSync(fora) ? readdirSync(fora).filter((a) => a.endsWith(".carga.json")).map((a) => JSON.parse(readFileSync(path.join(fora, a), "utf8"))) : [];
  if (d.length) console.log("\nDescartados: " + d.map((x) => `${x.unidade} (${x.motivo})`).join("; "));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url))));
