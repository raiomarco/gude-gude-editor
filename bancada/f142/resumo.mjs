// F142: resume os .jsonl de imagem.mjs. FALHA se faltar cenário esperado, se houver diferença, estado diferente, erro ou canvas no modo errado.
// uso: node resumo.mjs [--perfis v2.97:software:1,21PRs:gpu:2,...] [--tomadas 5] <a.jsonl[.gz]> ...
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { gunzipSync } from "node:zlib";
import { CASOS } from "./casos.mjs";

const TODOS = ["v2.97", "21PRs"].flatMap((b) => ["software", "gpu"].flatMap((r) => [1, 2].map((d) => `${b}:${r}:${d}`)));
const { values: o, positionals: arqs } = parseArgs({ allowPositionals: true, options: { perfis: { type: "string", default: TODOS.join(",") }, tomadas: { type: "string", default: "5" } } });
const linhas = new Map(), erros = new Map();
for (const a of arqs) {
  const bruto = readFileSync(a), texto = (a.endsWith(".gz") ? gunzipSync(bruto) : bruto).toString("utf8");
  for (const l of texto.split("\n")) if (l) { const x = JSON.parse(l), k = [x.base, x.raster, x.dpr, x.caso, x.custo, x.tomada, x.lado].join("|"); if (x.erro) erros.set(k, x.erro); else linhas.set(k, x); }
}
let falhou = !arqs.length || !linhas.size;
const tabela = [];
for (const perfil of o.perfis.split(",")) {
  const [base, raster, dpr] = perfil.split(":");
  const s = { perfil, esperados: 0, presentes: 0, tomadas: 0, comparados: 0, dif: 0, ruido: 0, estado: 0, reusoBase: 0, reusoCand: 0, canhoesParados: 0, problemas: [] };
  for (const caso of Object.keys(CASOS)) for (const custo of [2, 9]) {
    s.esperados++;
    const ref = linhas.get([base, raster, dpr, caso, custo, 1, "A"].join("|"));
    let completas = 0, variantesBase;
    if (ref) variantesBase = ref.quadros.map((_, i) => new Set(Array.from({ length: Number(o.tomadas) }, (_, t) => linhas.get([base, raster, dpr, caso, custo, t + 1, "A"].join("|"))?.quadros[i]?.hash)));
    for (let t = 1; t <= Number(o.tomadas); t++) for (const lado of ["A", "B"]) {
      const k = [base, raster, dpr, caso, custo, t, lado].join("|"), x = linhas.get(k);
      if (!x) { if (erros.has(k)) s.problemas.push(`${caso} ${custo}ms t${t} ${lado}: erro ${erros.get(k).split("\n")[0]}`); continue; }
      completas++; s.tomadas++;
      const [a, b] = x.acel;
      if (raster === "gpu" ? !(a > 0 && b > 0) || !/RTX 4090/.test(x.placa) || x.canvas2d !== "enabled" : a !== 0 || b !== 0 || x.canvas2d === "enabled") s.problemas.push(`${caso} ${custo}ms t${t} ${lado}: canvas no modo errado (${x.canvas2d}, sonda ${x.acel})`);
      for (const m of ["durante", "soltou", "estavel"]) if (!x.quadros.some((q) => q.nome.startsWith(m))) s.problemas.push(`${caso} ${custo}ms: sem quadro "${m}"`);
      const reuso = x.quadros.reduce((n, q) => n + (q.reuso || 0), 0);
      if (lado === "A") s.reusoBase += reuso; else { s.reusoCand += reuso; s.canhoesParados += x.quadros.reduce((n, q) => n + (q.canhoesParados || 0), 0); }
      if (!ref) continue;
      if (x.quadros.length !== ref.quadros.length) { s.problemas.push(`${caso} ${custo}ms t${t} ${lado}: ${x.quadros.length} quadros, a base tem ${ref.quadros.length}`); continue; }
      x.quadros.forEach((q, i) => {
        s.comparados++;
        if (q.estado !== ref.quadros[i].estado) s.estado++;
        if (q.hash !== ref.quadros[i].hash) {
          if (lado === "A") s.ruido++;
          else { s.dif++; s.problemas.push(`${caso} ${custo}ms t${t} quadro "${q.nome}": ${q.hash.slice(0, 12)} ≠ base ${ref.quadros[i].hash.slice(0, 12)}${variantesBase[i].has(q.hash) ? " (variante que a base também produz)" : ""}`); }
        }
      });
    }
    if (completas === 2 * Number(o.tomadas)) s.presentes++; else s.problemas.push(`${caso} ${custo}ms: FALTAM ${2 * Number(o.tomadas) - completas} tomadas`);
  }
  const ok = s.presentes === s.esperados && !s.dif && !s.estado && !s.problemas.length;
  if (!ok) falhou = true;
  s.resultado = ok ? "OK" : "FALHA";
  tabela.push(s);
}
console.log("| perfil | cenários completos/esperados | tomadas | quadros comparados | diferentes na candidata | base contra base | estado diferente | peças reaproveitadas base/cand (canhões) | resultado |\n|---|---|---|---|---|---|---|---|---|");
for (const s of tabela) console.log(`| ${s.perfil} | ${s.presentes}/${s.esperados} | ${s.tomadas} | ${s.comparados} | ${s.dif} | ${s.ruido} | ${s.estado} | ${s.reusoBase}/${s.reusoCand} (${s.canhoesParados}) | ${s.resultado} |`);
for (const s of tabela) if (s.problemas.length) console.log(`\n${s.perfil}: ${s.problemas.length} problemas\n  ` + s.problemas.slice(0, 40).join("\n  "));
console.log(falhou ? "\nRESULTADO: FALHA" : "\nRESULTADO: OK");
process.exitCode = falhou ? 1 : 0;
