// Fecha uma parte do fisica.sh ou do ciclos.sh. Sai com 1 se algo diferir, faltar, ou se a prova não exercitou o que devia.
import { existsSync, readFileSync as ler } from "node:fs";
const [pasta, modo, cand, ...casos] = process.argv.slice(2), t = {}, ruins = []; let iguais = 0, diferentes = 0, erros = 0;
const juntar = (o) => { for (const [k, v] of Object.entries(o)) if (typeof v === "number" && k !== "semente") t[k] = (t[k] || 0) + v; };
for (const c of casos) {
  if (c.endsWith(".json")) {
    const b = `${pasta}/${c.slice(0, -5)}`, l = existsSync(b + ".log") ? ler(b + ".log", "utf8").split("\n").find((x) => /^(IGUAL|DIFERENTE)/.test(x)) : null;
    if (existsSync(b + ".contas")) juntar(JSON.parse(ler(b + ".contas", "utf8")));
    if (!l) { erros++; ruins.push("ERRO " + c); } else if (l.startsWith("IGUAL")) iguais++; else { diferentes++; ruins.push(l); }
  } else {
    let o = null; try { o = JSON.parse(ler(`${pasta}/${c}.txt`, "utf8").trim().split("\n").at(-1)); } catch { /* sem resultado */ }
    if (o) juntar(o);
    if (!o) { erros++; ruins.push("ERRO " + c); } else if (o.resultado === "IGUAL") iguais++; else { diferentes++; ruins.push(`DIFERENTE ${c}: ${o.texto}`); }
  }
}
const confirma = cand !== "E" && cand !== "C", vazia = modo === "nunca" && confirma && !t.confirmadas;
if (vazia) ruins.push("PROVA VAZIA: nenhuma célula foi confirmada");
for (const r of ruins.slice(0, 12)) console.log("  " + r);
console.log(`${cand} ${modo}: iguais=${iguais} diferentes=${diferentes} erros=${erros} de ${casos.length} | ${JSON.stringify(t)}`);
process.exitCode = diferentes || erros || vazia ? 1 : 0;
