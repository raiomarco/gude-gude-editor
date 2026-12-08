import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const pasta = process.argv[2], apoio = join(pasta, "3d");
const pagina = readFileSync(join(apoio, "pagina.mjs"), "utf8");
const medidor = readFileSync(join(apoio, "medir-paralelo.mjs"), "utf8");
const mudar = (fonte, alvo, troca) => {
  assert(fonte.includes(alvo), alvo);
  return fonte.replace(alvo, troca);
};
writeFileSync(join(apoio, "pagina-captura.mjs"), mudar(pagina,
  "assinaturaRaster: f69.assinaturaRaster };",
  "assinaturaRaster: f69.assinaturaRaster, bytes: window.f82Capturar.includes(f69.rgbaAbertura) ? new Uint8Array(bytes.buffer).toBase64() : null };"));
let novo = mudar(medidor, './pagina.mjs";', './pagina-captura.mjs";');
novo = mudar(novo, 'const escopo = process.env.F73_SCOPE;',
  'const escopo = process.env.F73_SCOPE;\nconst quadrosAReter = new Set(process.env.F82_CAPTURAS.split(","));');
novo = mudar(novo, 'await context.addInitScript(relogio, modo === "prova" || somenteAbertura);',
  '$&\n    await context.addInitScript(hashes => { window.f82Capturar = hashes; }, [...quadrosAReter]);');
novo = mudar(novo, 'if (somenteAbertura) {\n      assert.deepEqual(erros, []);',
  'if (somenteAbertura) {\n      if (config.bytes && quadrosAReter.delete(config.rgba)) {\n        writeFileSync(join(process.env.TMPDIR, config.rgba + ".rgba"), Buffer.from(config.bytes, "base64"));\n      }\n      delete config.bytes;\n      assert.deepEqual(erros, []);');
novo = mudar(novo, 'for (let repeticao = 1; repeticao <= Number(process.env.F73_REPRODUCOES_V27 ?? 5); repeticao++)',
  'for (let repeticao = 1; quadrosAReter.size && repeticao <= Number(process.env.F73_REPRODUCOES_V27 ?? 5); repeticao++)');
writeFileSync(join(apoio, "medir-captura.mjs"), novo);
