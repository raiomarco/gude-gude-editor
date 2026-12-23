// Junta os registros de cada processo em dados/fisica.tsv e dados/fisica-contas.tsv.
import fs from "node:fs";
const [saida, dados] = process.argv.slice(2), casos = [], contas = [], soma = {};
for (const d of fs.readdirSync(saida).sort()) for (const f of fs.readdirSync(`${saida}/${d}`).sort()) {
  const t = fs.readFileSync(`${saida}/${d}/${f}`, "utf8"), caso = f.replace(/\.\w+$/, "");
  if (f.endsWith(".contas")) { contas.push([d, caso, t].join("\t")); continue; }
  const l = t.split("\n").find((x) => /^(IGUAL|DIFERENTE)/.test(x)) ?? "SEM RESULTADO";
  casos.push([d, caso, l].join("\t"));
  const g = d.replace(/^s\d+$/, "s1-s20").replace(/^f\d+$/, "f21-f40"), r = l.split(" ")[0]; ((soma[g] ??= {})[r] ??= 0); soma[g][r]++;
}
fs.writeFileSync(dados + "/fisica.tsv", casos.join("\n") + "\n"); fs.writeFileSync(dados + "/fisica-contas.tsv", contas.join("\n") + "\n");
console.log(soma);
