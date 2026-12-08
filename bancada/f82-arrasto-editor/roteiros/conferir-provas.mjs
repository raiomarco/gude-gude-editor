import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [evidencias, referencias, modo] = process.argv.slice(2);
assert(evidencias && referencias, "Informe evidências e a pasta de referências preparada");
const adiar = modo === "adiar";
const arquivo = nome => {
  const caminho = join(evidencias, nome);
  if (existsSync(caminho)) return readFileSync(caminho, "utf8");
  return gunzipSync(readFileSync(caminho + ".gz")).toString();
};
const jsonl = fonte => fonte.trim().split("\n").filter(Boolean).map(linha => JSON.parse(linha));
const fase = (nome, total, iguais, extra = {}) => console.log(JSON.stringify({ nome, total, iguais, ...extra }));
const chave = ({ nome, w, h }) => `${nome}:${w}x${h}`;
const variantesPendentes = [];

if (!adiar) {
  const fisica = arquivo("fisica.log").split("\n").filter(linha => linha.startsWith("IGUAL "));
  fase("fisica", 44, fisica.length);
  assert.equal(fisica.length, 44);
}

for (const [raster, perfil] of [["b", "b"], ["rtx", "a"]]) {
  const prefixo = adiar ? "adiar-editor" : "editor-f82";
  const editor = jsonl(arquivo(`${prefixo}-${perfil}.jsonl`)).filter(d => d.tipo !== "ambiente");
  assert.equal(editor.length, adiar ? 8 : 16);
  assert(editor.every(t => t.tipo === "imagem" && t.candidato.length === 162));
  const grupos = {};
  for (const { caso, candidato, controles } of editor) {
    for (const [i, quadro] of candidato.entries()) {
      const assinaturas = new Set(controles.map(t => JSON.stringify(t[i])));
      if (assinaturas.size > 1) {
        assert(controles.length >= 5);
        assert.equal(quadro.fase, "testar-carregando-simples");
      }
      const resultado = grupos[quadro.fase] ??= { total: 0, iguais: 0 };
      resultado.total++;
      if (assinaturas.has(JSON.stringify(quadro))) resultado.iguais++;
      else console.error(JSON.stringify({ raster, caso: caso.nome, i, fase: quadro.fase }));
    }
  }
  for (const [nome, { total, iguais }] of Object.entries(grupos)) {
    fase(nome, total, iguais, { raster });
    assert.equal(iguais, total);
  }
  const ref = new Map(jsonl(readFileSync(join(referencias, `ref-${raster}.jsonl`), "utf8"))
    .filter(d => d.tipo === "tomada").map(d => [chave(d.caso), d]));
  for (const worker of ["w0", "w1"]) {
    const tomadas = jsonl(arquivo(`f73-${raster}-${worker}.jsonl`)).filter(d => d.tipo !== "ambiente" && d.tipo !== "repeticao");
    assert.equal(tomadas.length, 40);
    let quadros = 0, aberturas = 0;
    for (const t of tomadas) {
      assert.equal(t.tipo, "revalidacao");
      const original = ref.get(chave(t.caso));
      assert.deepEqual(t.hashes, original.hashes.v27);
      quadros += t.hashes.length;
      if (original.variantesPrimeiro.includes(t.abertura)) aberturas++;
      else {
        const caso = `${t.caso.nome}-${t.caso.w}x${t.caso.h}-${worker}`;
        const reteste = jsonl(arquivo("reteste-aberturas.jsonl"))
          .find(d => d.caso === caso && d.hash === t.abertura);
        if (reteste?.controles.length >= 5 && reteste.controles.includes(t.abertura)) aberturas++;
        else variantesPendentes.push({ raster, caso, hash: t.abertura, controles: reteste?.controles.length ?? 0 });
      }
    }
    fase("f73", 3300, quadros, { raster, worker, aberturas });
    assert.equal(quadros, 3300);
  }
  if (adiar) continue;
  let r5 = 0;
  for (const dpr of [1, 2]) {
    const tomadas = jsonl(arquivo(`r5-${raster}-${dpr}.jsonl`)).filter(t => t.tipo === "prova" || t.tipo === "erro");
    for (const t of tomadas) {
      assert.equal(t.tipo, "prova");
      assert(t.controle && !t.rgba.length && !t.estados.length);
      assert.equal(t.quadrosB.length, t.quadros);
      for (const [i, hash] of t.quadrosB.entries()) {
        const assinaturas = new Set(t.controles.map(controle => controle[i]));
        if (assinaturas.size > 1) assert(i === 0 && t.controles.length >= 5);
        assert(assinaturas.has(hash), t.caso);
      }
      r5 += t.quadros;
    }
  }
  fase("r5", 1080, r5, { raster });
  assert.equal(r5, 1080);
  const pagina = jsonl(arquivo(`iframes-${raster}.jsonl`));
  assert(pagina.every(t => t.erros.length === 0));
  const quadros = pagina.flatMap(t => t.tomadas);
  const iguais = quadros.filter(q => q.pixels === 0 && q.hashes[0] === q.hashes[1] && q.poseIgual).length;
  fase("pagina", quadros.length, iguais, { raster });
  assert.equal(quadros.length, 512);
  assert.equal(iguais, quadros.length);
}

if (variantesPendentes.length) {
  console.error(JSON.stringify({ variantesPendentes }));
  process.exitCode = 1;
}
