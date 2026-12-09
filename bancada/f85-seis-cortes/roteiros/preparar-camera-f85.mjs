import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
function gerar(origem, destino, trocas) {
  let texto = readFileSync(join(pasta, origem), "utf8");
  for (const [antes, depois] of trocas) {
    assert(texto.includes(antes), origem + " — " + antes);
    texto = texto.replace(antes, () => depois);
  }
  writeFileSync(join(pasta, destino), texto);
}

gerar("instrumentar.mjs", "instrumentar-f85.mjs", [
  ['cam = window.f69.camaraFinal = window.f69.camera(sim, cam, agora);',
   process.env.F85_PERSISTIR_CAMERA === "1"
     ? 'cam = teste.cam = window.f69.camaraFinal = window.f69.camera(sim, cam, agora);'
     : 'cam = window.f69.camaraFinal = window.f69.camera(sim, cam, agora);'],
  [`    texto = texto.replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, )/g,
      "$1teste.desenho.queda = window.f69.queda?.(sim) ?? null;$1$2");`,
  `    texto = texto.replace(/(\\s+)(desenharQuadro\\(teste\\.desenho, ctx, (cam|teste\\.cam),)/g,
      "$1teste.desenho.queda = window.f69.queda?.(sim) ?? null;$1window.f69.cameraPintada = { ...$3 };$1$2");`],
]);
gerar("pagina-extra.mjs", "pagina-f85.mjs", [
  ["corteOcupado, dt, capturar, dtF84 })", "corteOcupado, dt, capturar, dtF84, igualarCamera })"],
  [`  for (const segue of [true, false]) {
    f69.acompanhar = segue;`,
  `  for (const segue of [true, false]) {
    if (!segue && igualarCamera) {
      // No gancho antigo, seguir já escreve em teste.cam. No novo, só muda
      // o argumento de desenho. Congele a última câmera efetivamente pintada.
      Object.assign(teste.cam, f69.cameraPintada);
      f69.camaraFinal = null;
    }
    f69.acompanhar = segue;`],
  ["let retrato, quedasAntesDoCorteOcupado, captura, canhao;", "const camerasPintadas = [];\n  let retrato, quedasAntesDoCorteOcupado, captura, canhao;"],
  ["    quadros.push({ fase, tremendo:", `    if (!f69.cameraPintada) throw Error("Câmera de desenho não registrada");
    const { x: px, y: py, zoom: pz } = f69.cameraPintada;
    camerasPintadas.push([px, py, pz]);
    quadros.push({ fase, tremendo:`],
  ["const { cam } = quadros.at(-1), c = centros.get(id);", "const cam = f69.cameraPintada, c = centros.get(id);"],
  ["captura, canhao, contagem: window.f84Contagem };", "captura, canhao, camerasPintadas, contagem: window.f84Contagem };"],
]);
gerar("medir-extra.mjs", "medir-f85.mjs", [
  ['from "./instrumentar.mjs"', 'from "./instrumentar-f85.mjs"'],
  ['from "./pagina-extra.mjs"', 'from "./pagina-f85.mjs"'],
  ["dtF84: Number(process.env.F84_CUSTO),", 'dtF84: Number(process.env.F84_CUSTO), igualarCamera: process.env.F85_IGUALAR_CAMERA !== "0",'],
  ["cortes: alvo.cortes, contagem: alvo.contagem,", "cortes: alvo.cortes, contagem: alvo.contagem, camerasPintadas: alvo.camerasPintadas, camerasOriginais: esperado.camerasPintadas,"],
  ["contagem: alvo.contagem });", "contagem: alvo.contagem, camerasPintadas: alvo.camerasPintadas });"],
  ['  assert.deepEqual(alvo.cortes, ref.cortes);', `  assert.deepEqual(alvo.cortes, ref.cortes);
  if (process.env.F85_IGUALAR_CAMERA !== "0") {
    assert.deepEqual(alvo.camerasPintadas, ref.camerasOriginais, "Câmera efetiva diferente");
  }`],

  ["    if (JSON.stringify(fisicaA) !== JSON.stringify(fisicaB)) estados.push(i);",
    `    if (JSON.stringify(fisicaA) !== JSON.stringify(fisicaB) ||
          (process.env.F85_IGUALAR_CAMERA !== "0" &&
           JSON.stringify(esperado.camerasPintadas[i]) !== JSON.stringify(amostra.camerasPintadas[i]))) estados.push(i);`],
]);
