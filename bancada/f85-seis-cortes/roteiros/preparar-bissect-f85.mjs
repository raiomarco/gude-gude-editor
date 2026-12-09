import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [pasta] = process.argv.slice(2);
const texto = readFileSync(join(pasta, "medir-extra.mjs"), "utf8");
const antes = '          corpo = instrumentar(arquivo, corpo.toString(), modo === "pixel" ? "fita" : modo, sonda);';
assert(texto.includes(antes));
writeFileSync(join(pasta, "medir-bissect-f85.mjs"), texto.replace(antes, () => `          if (arquivo === "externo.js" && id === "candidata" && process.env.F85_HISTORICO === "1") {
            corpo = corpo.toString();
            const de = corpo.indexOf("async function recomecar(");
            const ate = corpo.indexOf("\\nfunction fecharMotorDoTeste(", de);
            assert(de >= 0 && ate > de);
            const trecho = corpo.slice(de, ate);
            assert(trecho.includes("\\n  const vez = ++teste.vez;"));
            assert(trecho.includes("\\n  const vez = teste.vez;"));
            corpo = corpo.slice(0, de) + trecho.replace("\\n  const vez = teste.vez;", "") + corpo.slice(ate);
          }
${antes}`));
