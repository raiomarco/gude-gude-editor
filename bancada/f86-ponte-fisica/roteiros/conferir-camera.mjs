import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

const [evidencias, controles, pagina] = process.argv.slice(2);
assert(evidencias, "Informe a pasta de evidências");
assert(pagina === undefined || pagina === "--pagina");

function ler(nome, pasta = evidencias) {
  const caminho = join(pasta, `${nome}.jsonl`);
  const dados = existsSync(caminho) ? readFileSync(caminho) : gunzipSync(readFileSync(caminho + ".gz"));
  const linhas = dados.toString().trim().split("\n").map(JSON.parse);
  const tomadas = linhas.filter(t => ["tomada", "revalidacao", "erro"].includes(t.tipo));
  const casos = new Map(tomadas.map(t => {
    assert.notEqual(t.tipo, "erro", t.erro);
    return [t.caso.nome, t];
  }));
  assert.equal(casos.size, tomadas.length, nome);
  return casos;
}

function conferir(originais, tomadas, casos, custo, nome) {
  assert.deepEqual([...tomadas.keys()].sort(), casos, nome);
  for (const [caso, t] of tomadas) {
    const ref = originais.get(caso);
    assert(ref.aa.length >= 1 && ref.aa.every(a => a.aberturaIgual && !a.rgba.length && !a.estados.length), caso);
    assert.equal(t.custo, custo);
    assert.equal(t.quadros, 93);
    assert.equal(new Set(t.cortes.map(c => c.id)).size, 6);
    assert.equal(t.camerasPintadas.length, t.quadros);
    assert(t.camerasPintadas.every(cam => cam.length === 3 && cam.every(Number.isFinite)), caso);
    assert.deepEqual(t.camerasPintadas, ref.camerasOriginais, caso);
    assert.deepEqual(t.hashes.candidata ?? t.hashes, ref.hashes.v27, caso);
    assert(ref.variantesPrimeiro.includes(t.abertura ?? t.candidata.primeira), caso);
    assert.deepEqual(t.cortes, ref.cortes, caso);
  }
  console.log(JSON.stringify({ nome, casos: tomadas.size, quadros: tomadas.size * 93, passou: true }));
}

const todos = ["cima4-queda-1", "cima4-queda-2", "tudo-caro-queda-1", "tudo-caro-queda-2"];
for (const raster of ["b", "rtx"]) {
  for (const custo of [2, 9]) {
    const semWorker = `extra-${raster}-w0-${custo}`;
    const comWorker = `extra-${raster}-w1-${custo}`;
    const originais = ler(semWorker, controles);
    conferir(originais, ler(semWorker), todos, custo, semWorker);
    conferir(originais, ler(comWorker), todos, custo, comWorker);
    if (pagina && custo === 2) {
      const nome = `seis-pagina-${raster}-w0-2`;
      conferir(originais, ler(nome), ["cima4-queda-2", "tudo-caro-queda-1"], custo, nome);
    }
  }
}
