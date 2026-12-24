// P158: resume os .jsonl de dados-medida. uso: node bancada/p158/resumo.mjs
import { readFileSync, readdirSync } from "node:fs"; const d = new URL("dados-medida/", import.meta.url);
const ler = (f) => readFileSync(new URL(f, d), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
for (const f of readdirSync(d).filter((x) => x.endsWith(".jsonl")).sort()) {
  const l = ler(f), js = (x) => (x.texto || "").split("\n").filter((q) => q.startsWith("{")).map((q) => JSON.parse(q)), c0 = l.filter((x) => x.codigo === 0).length;
  if (f === "memoria.jsonl") {
    const fotos = ["editor aberto", "1º Testar", "1ª volta", "moveu", "2º Testar", "2ª volta", "3º Testar", "3ª volta"], med = (v) => v.sort((a, b) => a - b)[v.length >> 1];
    for (const a of ["V", "R", "S"]) { const r = l.map((x) => js(x)[0]).filter((x) => x?.lado === a); console.log("memória absoluta (MiB)", a, r.length, "rodadas:", fotos.map((n) => { const v = r.map((x) => x.baseMiB + x.fotos[n]); return `${n} ${med([...v]).toFixed(1)} [${Math.min(...v).toFixed(1)}–${Math.max(...v).toFixed(1)}] pistas ${[...new Set(r.map((x) => x.fotos[n + " (pistas vivas)"]))]}`; }).join(" | ")); }
    continue;
  }
  const extra = {}; for (const x of l) for (const r of js(x).concat(x.r ? [x.r] : [])) for (const k of ["linhas", "eventos", "quadros", "sequencias", "passos", "corridas", "contas", "codigos", "leituras", "diferentes"]) if (typeof r[k] === "number") extra[k] = (extra[k] || 0) + r[k];
  if (f.startsWith("fisica-")) { extra.iguais = l.reduce((t, x) => t + (x.texto.match(/^IGUAL/gm) || []).length, 0); extra.diferentes = l.reduce((t, x) => t + (x.texto.match(/^DIFERENTE/gm) || []).length, 0); }
  console.log(f, `${c0} de ${l.length} com código 0`, JSON.stringify(extra), l.filter((x) => x.codigo !== 0).length && !/erro|controle/.test(f) ? "REPROVOU: " + l.filter((x) => x.codigo !== 0).map((x) => x.nome).join("; ") : "");
}
