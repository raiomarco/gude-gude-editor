import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

for (const arquivo of process.argv.slice(2)) {
  const [, lados, custo, worker] = basename(arquivo).match(/^seis-(ab|cd)-(2|9)-(0|1)\.jsonl$/);
  const dados = readFileSync(arquivo, "utf8").trim().split("\n").map(JSON.parse);
  const tomadas = dados.filter(d => d.tipo === "tomada");
  const perfil = dados.filter(d => d.tipo === "renderer-tomada");
  assert.equal(tomadas.length, 4, arquivo);
  assert.equal(perfil.length, 12, arquivo);
  for (const p of perfil) {
    assert.equal(p.renderer, "Disabled");
    for (const k of ["canvas", "raster", "composicao"]) assert.equal(p[k], "disabled_software");
  }
  for (const t of tomadas) {
    assert.equal(t.custo, Number(custo));
    assert.equal(t.quadros, 93);
    assert.equal(t.cortes.length, 6);
    for (const r of [...t.aa, t.base, t.candidata]) {
      assert.equal(r.aberturaIgual, true);
      assert.deepStrictEqual(r.rgba, []);
      assert.deepStrictEqual(r.estados, []);
    }
    assert.deepStrictEqual(t.camerasPintadas, t.camerasOriginais);
    console.log(JSON.stringify({lados,custo:Number(custo),worker:Number(worker),pista:t.caso.pista,
      dpr:t.caso.dpr,quadros:t.quadros,abertura:true,cortes:t.cortes.length}));
  }
}
