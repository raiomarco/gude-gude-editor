import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pasta = join(process.argv[2], "3d");
let fonte = readFileSync(join(pasta, "medir-paralelo.mjs"), "utf8");
const mudar = (alvo, troca) => {
  assert(fonte.includes(alvo), alvo);
  fonte = fonte.replace(alvo, troca);
};
mudar('const base = "a174470", v27 = base;', 'const base = "0e88584", v27 = "a174470";');
mudar('if (idsAbertura.includes("sem-sonda"))', 'if (idsAbertura.includes("sem-raster")) copias["sem-raster"] = base;\n$&');
mudar('if (id === "sem-sonda") corpo = corpo.replace(leitura, "false");',
      'if (id === "sem-raster") corpo = corpo.replaceAll(/usaRasterDeCobertura\\((?:tela\\.ownerDocument|documento)\\)/g, "false");\n            else $&');
writeFileSync(join(pasta, "medir-sem-raster.mjs"), fonte);
