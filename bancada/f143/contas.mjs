import fs from "node:fs";
const [prefixo] = process.argv.slice(2), t = {}; let casosComParcial = 0, n = 0;
for (const d of fs.readdirSync("/tmp/gude-f143/saida").filter((d) => new RegExp("^" + prefixo + "\\d+$").test(d))) for (const f of fs.readdirSync("/tmp/gude-f143/saida/" + d).filter((f) => f.endsWith(".contas"))) {
  const o = JSON.parse(fs.readFileSync(`/tmp/gude-f143/saida/${d}/${f}`)); n++; if (o.passosParcial) casosComParcial++; for (const [k, v] of Object.entries(o)) t[k] = (t[k] || 0) + v; }
console.log(prefixo, n, "casos;", casosComParcial, "com passos de grade parcial;", JSON.stringify(t));
