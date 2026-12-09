import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
const arquivo = process.argv[2];
let texto = readFileSync(arquivo, 'utf8');
const ancora = '    texto = texto.replace(/(\\s+)(desenharQuadro';
assert(texto.includes(ancora));
texto = texto.replace(ancora, `    if (!texto.includes("function pintarQuadroDoTeste")) {
      texto = texto.replace("desenharQuadro(teste.desenho, ctx, teste.cam,",
        "desenharQuadro(teste.desenho, ctx, window.f69.acompanhar ? (window.f69.camaraFinal = window.f69.camera(sim, teste.cam, agora)) : teste.cam,");
    }
${ancora}`);
for (const arq of ['teste-worker.js', 'teste-no-worker.js']) {
  texto = texto.replace(`} else if (arquivo === "${arq}") {`, `} else if (arquivo === "${arq}" && modo !== "janela") {`);
}
writeFileSync(arquivo, texto);
