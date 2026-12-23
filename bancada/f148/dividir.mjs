// F148: parte as referências longas do conferir.mjs em arquivos de poucos casos, para cada comando caber em 2 minutos.
// uso: node dividir.mjs <pasta de saída>     (a soma dos casos tem de continuar 57)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const saida = process.argv[2], raiz = new URL("../", import.meta.url), PARTES = { estresse: 5, extra: 2, queda: 2 }; let total = 0;
mkdirSync(saida, { recursive: true });
for (const f of readdirSync(raiz).filter((q) => /^referencia-d0b95ec.*\.json$/.test(q))) {
  const r = JSON.parse(readFileSync(new URL(f, raiz), "utf8")), nome = f.slice(0, -5), n = PARTES[nome.split("-").at(-1)] || 1;
  if (!Array.isArray(r.casos)) { total += Object.keys(r.casos).length; writeFileSync(path.join(saida, f), JSON.stringify(r)); continue; }
  total += r.casos.length;
  for (let k = 0; k < n; k++) writeFileSync(path.join(saida, `${nome}${n > 1 ? `-${k + 1}` : ""}.json`), JSON.stringify({ ...r, casos: r.casos.filter((_, i) => i % n === k) }));
}
console.log(`casos: ${total}`); process.exit(total === 57 ? 0 : 1);
