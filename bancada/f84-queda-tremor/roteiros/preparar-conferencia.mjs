import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [pasta] = process.argv.slice(2);
const origem = join(pasta, "conferir-f83.mjs");
let texto = readFileSync(origem, "utf8");
const trocar = (de, para) => {
  assert(texto.includes(de), de);
  texto = texto.replace(de, para);
};
trocar("const [pasta, referencias, sha, paginaSha, f82]", "const [pasta, referencias, sha, paginaSha]");
trocar("assert(pasta && referencias && sha && paginaSha && f82);", "assert(pasta && referencias && sha && paginaSha);");
const inicio = texto.indexOf("  const parcial = "), fim = texto.indexOf("  const tomadas = dados.filter", inicio);
assert(inicio > 0 && fim > inicio);
texto = texto.slice(0, inicio) + `  const dados = lerProva(nome);
  const ambiente = dados.find(t => t.tipo === "perfil");
  conferirRaster(ambiente, raster);
  assert(ambiente.base.startsWith("a174470") && ambiente.dpr === dpr);
` + texto.slice(fim);
trocar("return { quadros, casos: casos.size, reaproveitados: parcial ? (dpr === 1 ? 540 : 408) : 0 };", "return { quadros, casos: casos.size };");
const editorInicio = texto.indexOf("  const mesmaRevisao = sha.startsWith"), editorFim = texto.indexOf("  const ambiente = linhas.find", editorInicio);
assert(editorInicio > 0 && editorFim > editorInicio);
texto = texto.slice(0, editorInicio) + '  const linhas = lerProva(`editor-f82-${perfil}.jsonl`);\n' + texto.slice(editorFim);
trocar("return { quadros: 1296, reaproveitados: mesmaRevisao, fases };", "return { quadros: 1296, fases };");
const repeticao = texto.indexOf("  if (raster === \"rtx\") {\n    conferir(\"abertura-1280x720");
assert(repeticao > 0);
const final = texto.indexOf("\n}", repeticao);
texto = texto.slice(0, repeticao) + `  for (const worker of ["w0", "w1"]) for (const custo of [2, 9]) {
    conferir(\`extra-\${raster}-\${worker}-\${custo}\`, () => conferirExtra(raster, worker, custo));
  }` + texto.slice(final);
trocar("assert.equal(tomadas.length, 32);", "assert.equal(tomadas.length, 64);");
trocar("assert.equal(quadros.length, 512);", "assert.equal(quadros.length, 1024);");
trocar('const tomadas = lerProva(`iframes-' + '$' + '{raster}.jsonl`);', 'const tomadas = [...lerProva(`iframes-' + '$' + '{raster}.jsonl`), ...lerProva(`iframes-' + '$' + '{raster}-9.jsonl`)];');
const aux = `
function conferirExtra(raster, worker, custo) {
  const linhas = lerProva(\`extra-\${raster}-\${worker}-\${custo}.jsonl\`);
  const ambiente = linhas.find(t => t.tipo === "ambiente");
  conferirRaster(ambiente, raster);
  assert(ambiente.candidata.startsWith(sha) && ambiente.base.startsWith("a174470"));
  const tomadas = linhas.filter(t => !["ambiente", "repeticao"].includes(t.tipo));
  assert.equal(tomadas.length, 4);
  const casos = new Set();
  const ref = worker === "w1" ? new Map(lerProva("extra-" + raster + "-w0-" + custo + ".jsonl").filter(t => t.tipo === "tomada").map(t => [chavesF73(t.caso), t])) : new Map();
  let quadros = 0;
  for (const t of tomadas) {
    assert(["tomada", "revalidacao"].includes(t.tipo), t.erro);
    assert.equal(t.custo, custo);
    assert.equal(t.quadros, 93);
    assert.equal(t.cortes.length, 6);
    assert.equal(new Set(t.cortes.map(c => c.id)).size, 6);
    if (t.tipo === "tomada") {
      assert(t.variantesPrimeiro.includes(t.candidata.primeira));
      assert(t.aa.every(a => !a.rgba.length && !a.estados.length && a.aberturaIgual));
      assert(!t.candidata.rgba.length && !t.candidata.estados.length);
      assert.deepEqual(t.hashes.candidata, t.hashes.v27);
    } else {
      const original = ref.get(chavesF73(t.caso));
      assert.equal(worker, "w1");
      assert(t.aberturaIgual && original.variantesPrimeiro.includes(t.abertura));
      assert(!t.rgba.length && !t.fisica.length);
      assert.deepEqual(t.hashes, original.hashes.v27);
      assert.deepEqual(t.cortes, original.cortes);
    }
    const fases = Object.groupBy(t.fases, ([fase]) => fase);
    assert.equal(fases.porteira.length, 3);
    for (const camera of ["seguindo", "parada"]) {
      assert.equal(fases[camera + "/antes"].length, 3);
      assert.equal(fases[camera + "/queda"].length, 15);
      for (const parte of ["início", "meio", "fim"]) {
        assert.equal(fases[camera + "/tremor/" + parte].length, 9);
      }
    }
    casos.add(t.caso.pista + ":" + t.caso.dpr);
    quadros += t.quadros;
  }
  assert.deepEqual([...casos].sort(), ["cima4:1", "cima4:2", "tudo-caro:1", "tudo-caro:2"]);
  return { casos: casos.size, quadros, aberturas: casos.size, cortes: casos.size * 6 };
}
`;
trocar('conferir("fisica", () => {', aux + '\nconferir("fisica", () => {');
writeFileSync(join(pasta, "conferir-f84.mjs"), texto);
