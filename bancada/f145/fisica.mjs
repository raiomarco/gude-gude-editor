// F145: os 57 casos de conferir.mjs contra a candidata, em 4 partes de menos de 2 min (a referência de estresse, a mais longa, vai dividida).
// uso: node bancada/f145/fisica.mjs <S|R> <1|2|3|4> [--pasta=...]
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { preparar } from "./arvores.mjs";
const args = process.argv.slice(2), [nome, parte] = args.filter((a) => !a.startsWith("--")), pasta = preparar(args.find((a) => a.startsWith("--pasta="))?.slice(8));
const bancada = path.resolve(import.meta.dirname, ".."), ref = (f) => path.join(bancada, `referencia-d0b95ec${f}.json`), tmp = mkdtempSync(path.join(os.tmpdir(), "gude-f145-ref-"));
const estresse = (i, j) => { const r = JSON.parse(readFileSync(ref("-estresse"), "utf8")), f = path.join(tmp, "estresse.json"); r.casos = r.casos.slice(i, j); writeFileSync(f, JSON.stringify(r)); return f; };
const partes = { 1: () => [estresse(0, 4)], 2: () => [estresse(4, 7)], 3: () => [estresse(7), ref("-extra")], 4: () => [ref(""), ref("-queda"), ref("-v295"), ref("-v296"), ref("-v297"), ref("-botao-e-porta")] };
let iguais = 0, ruins = 0;
try {
  for (const f of partes[parte]()) {
    const r = spawnSync(process.execPath, [path.join(bancada, "conferir.mjs"), "comparar", path.join(pasta, nome), f], { encoding: "utf8", maxBuffer: 1 << 28 });
    process.stdout.write(r.stdout); process.stderr.write(r.stderr);
    iguais += (r.stdout.match(/^IGUAL/gm) || []).length; if (r.status) ruins++;
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(`PARTE ${parte}: ${iguais} iguais, ${ruins} referência(s) com falha`);
process.exit(ruins ? 1 : 0);
