// F147: roda as unidades de um lote, até 4 processos, e para em 110 s. Repetir o MESMO comando continua de onde parou, até «COMPLETO».
// uso: node bancada/f147/fila.mjs <fumaca|prova|c1|juncao|controle|contagem|fisica|conferir> [--processos 4] [--resumo]
// Uma linha por unidade em dados/<lote>.jsonl (com a hora e o load1). Encerra só os próprios filhos; unidade interrompida volta para a fila.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
const op = process.argv.slice(2), lote = op[0], P = op.includes("--processos") ? Math.min(4, Number(op[op.indexOf("--processos") + 1])) : 4, aqui = (x) => fileURLToPath(new URL(x, import.meta.url)), raiz = aqui("../../");
const PEQUENAS = ["cima1", "cima2", "cima3", "canhoes-4", "canhoes-8", "canhoes-16", "apocalipse", "botao-e-porta", "bumper-e-caixa", "canhoes-cruzados", "funil-com-pinos", "pecas-v25", "portal-e-encontro"], GRANDES = ["tudo-caro", "cima4", "canhoes-198"];
const us = [], prova = (a, p, s, n, ...x) => us.push({ nome: ["prova", a, p, s, n, ...x].join(" "), args: [aqui("prova.mjs"), a, p, String(s), String(n), ...x] });
// 1.000 sequências por árvore: 13 pequenas × 4 sementes × 18 = 936, e 3 grandes × 11 sementes × 2 = 66 → 1.002
const mil = (a) => { for (let s = 1; s <= 11; s++) for (const p of GRANDES) prova(a, p, s, 2); for (let s = 1; s <= 4; s++) for (const p of PEQUENAS) prova(a, p, s, 18); };
if (lote === "fumaca") for (const a of ["R", "C1", "C2", "J"]) prova(a, "botao-e-porta", 99, 3);
else if (lote === "prova") mil("C2");
else if (lote === "juncao") mil("J");
else if (lote === "c1") for (let s = 1; s <= 2; s++) for (const p of PEQUENAS) prova("C1", p, s, 8);
else if (lote === "controle") { for (const e of ["E1", "E2", "E3", "E6", "E7"]) for (const p of ["cima1", "pecas-v25"]) prova(e, p, 1, e === "E7" ? 15 : 6); for (const p of ["canhoes-cruzados", "canhoes-8"]) prova("E4", p, 1, 6); for (const p of ["cima1", "cima3", "pecas-v25"]) prova("E8", p, 1, 12);
  us.push({ nome: "dirigidos E5", args: [aqui("dirigidos.mjs"), "E5"] }); }
// (mesmas sementes nas quatro árvores: as ações são as mesmas, só muda quantas montagens fazem)
else if (lote === "contagem") for (const a of ["R", "C1", "C2", "J"]) for (const p of ["cima1", "pecas-v25", "canhoes-cruzados"]) prova(a, p, 7, 40, "--so-contar");
else if (lote === "fisica") for (const a of ["C2", "J"]) for (const p of ["cima1", "cima3", "botao-e-porta", "canhoes-8"]) us.push({ nome: `fisica ${a} ${p}`, args: [aqui("fisica.mjs"), a, p] });
else if (lote === "conferir") {
  // os 57 casos da v2.97; a referência de estresse (142 s inteira na F142) vai um caso por vez
  mkdirSync(aqui("dados/partes"), { recursive: true });
  for (const f of readdirSync(raiz + "bancada").filter((x) => /^referencia-d0b95ec.*\.json$/.test(x)).sort()) {
    const inteira = path.join(raiz, "bancada", f), ref = JSON.parse(readFileSync(inteira, "utf8")), partes = [];
    if (f.includes("estresse") && Array.isArray(ref.casos)) ref.casos.forEach((c, i) => { const q = aqui(`dados/partes/${i}-${f}`); writeFileSync(q, JSON.stringify({ ...ref, casos: [c] })); partes.push(q); }); else partes.push(inteira);
    for (const q of partes) us.push({ nome: `conferir ${path.basename(q)}`, args: [raiz + "bancada/conferir.mjs", "comparar", aqui("arvores/C2"), q] });
  }
} else { console.error("lote desconhecido: " + lote); process.exit(2); }
const pasta = aqui("dados/"), saida = `${pasta}${lote}.jsonl`; mkdirSync(pasta, { recursive: true });
const feitas = () => existsSync(saida) ? readFileSync(saida, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
if (!op.includes("--resumo")) {
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  const ja = new Set(feitas().map((x) => x.nome)), fila = us.filter((u) => !ja.has(u.nome)), vivos = new Set(); let parou = false;
  const fim = setTimeout(() => { parou = true; for (const f of vivos) f.kill(); }, 110000);
  await Promise.all(Array.from({ length: P }, async () => { while (fila.length && !parou) { const u = fila.shift(), t = Date.now(); await new Promise((ok) => { const f = spawn(process.execPath, u.args, { cwd: raiz }); let o = "", e = ""; vivos.add(f); f.stdout.on("data", (d) => o += d); f.stderr.on("data", (d) => e += d);
    f.on("close", (codigo, sinal) => { vivos.delete(f); if (sinal) return ok(); let r = null; try { r = JSON.parse(o); } catch { /* conferir.mjs escreve texto */ }
      appendFileSync(saida, JSON.stringify({ nome: u.nome, codigo, segundos: +((Date.now() - t) / 1000).toFixed(1), hora: new Date().toISOString(), load1: +os.loadavg()[0].toFixed(1), r, texto: r ? undefined : (o + e).trim().slice(-400) }) + "\n"); ok(); }); }); } }));
  clearTimeout(fim);
}
const l = feitas(), falta = us.length - l.length, soma = (f) => l.reduce((t, x) => t + (f(x.r || {}) || 0), 0), bons = l.filter((x) => x.codigo === 0).length;
console.log(`${lote}: ${l.length} de ${us.length} unidades; código 0 em ${bons}, outro em ${l.length - bons}; ${soma((r) => r.sequencias)} sequências, ${soma((r) => r.passos)} passos, ${soma((r) => r.quadros)} quadros, ${soma((r) => r.testes)} vezes no Testar, ${soma((r) => r.valores)} valores, ${soma((r) => r.diferentes)} diferentes`);
if (lote === "controle") for (const e of ["E1", "E2", "E3", "E4", "E5", "E6", "E7", "E8"]) { const q = l.filter((x) => x.nome.split(" ")[1] === e); console.log(`  ${e}: acusado em ${q.filter((x) => x.codigo === 1 && x.r).length} de ${q.length}`); }
else for (const x of l.filter((x) => x.codigo !== 0).slice(0, 6)) console.log(`  REPROVOU ${x.nome} (código ${x.codigo}): ${JSON.stringify(x.r?.primeiras?.[0] ?? x.r ?? x.texto).slice(0, 400)}`);
if (lote === "contagem" && !falta) {   // montagens por ação, e quantas sumiram em relação à base
  const T = {}; for (const x of l) { const t = T[x.r.arvore] ??= { a: {}, m: {} }; for (const [k, v] of Object.entries(x.r.acoes)) t.a[k] = (t.a[k] || 0) + v; for (const [k, v] of Object.entries(x.r.montagens)) t.m[k] = (t.m[k] || 0) + v; }
  console.log("ação            vezes      R     C1     C2      J"); for (const k of Object.keys(T.R.a).sort()) console.log(k.padEnd(14), String(T.R.a[k]).padStart(6), ...["R", "C1", "C2", "J"].map((a) => String(T[a].m[k] || 0).padStart(6)));
}
console.log(falta ? `FALTAM ${falta}: repita o mesmo comando` : "COMPLETO"); process.exit(falta ? 3 : 0);
