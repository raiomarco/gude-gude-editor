// A34. Rode com Node a partir da raiz de ensaio, onde ficam base e opt.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

for (const lado of ["base", "opt"]) {
  const { montarPista, PISTAS_OFICIAIS } = await import(pathToFileURL(resolve(lado, "blocos.js")));
  const ids = Object.keys(PISTAS_OFICIAIS);
  assert.deepEqual(ids.sort(), ["cima1", "cima2", "cima3", "cima4"]);
  for (const id of ids) {
    const def = { ...PISTAS_OFICIAIS[id], riscos: [{ raio: 10 }], faixas: [{}], visual: { lateral: -1, camera: -1 } };
    const { pista } = montarPista(def, { quantas: 10, lados: false, encontros: false });
    for (const chave of ["riscos", "faixas", "visual", "contornos"]) {
      assert(!Object.hasOwn(pista, chave), [lado, id, chave].join("/"));
    }
  }
  console.log(lado, ids.length, "montagens sem campos extras");
}
