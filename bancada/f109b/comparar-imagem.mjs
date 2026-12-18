// Os seis contextos têm uma barreira por quadro no gancho de SHA-256 da R8c.
// Controles adicionais usam trios de páginas novas da base intacta.
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { conferir, novaCena, finalizarTrio } from "./captura.mjs";
const digest = fita => createHash("sha256").update(JSON.stringify(fita.map(q => q.estado))).digest("hex");
export async function compararImagem({tomar, nomes, emitir}) {
  const lote = async (ids, inicial) => {
    novaCena(ids.length, inicial);
    const fitas = await Promise.all(ids.map(id => tomar(id)));
    finalizarTrio();
    for (const fita of fitas) {
      assert(fita.length);
      assert.deepEqual(fita.map(q => q.estado), fitas[0].map(q => q.estado), "Estado ou câmera");
      for (const [i, {hash}] of fita.entries()) {
        assert.match(hash, /^[a-f0-9]{64}$/);
        conferir(hash, inicial ? hash !== inicial[i] : fitas.some(f => f[i].hash !== hash));
      }
    }
    return fitas;
  };
  const [base, segunda, ...alvos] = await lote(["base","base",...nomes]);
  const inicial = base.map(q => q.hash), estado = digest(base);
  const vistos = inicial.map(() => new Set());
  let controles = 0;
  function registrar(fita) {
    assert.equal(digest(fita), estado);
    const hashes = fita.map(q => q.hash);
    hashes.forEach((h,i) => vistos[i].add(h));
    emitir({tipo:"controle", tomada:++controles, estadoSHA256:estado, hashes});
  }
  registrar(base);
  registrar(segunda);
  const trio = async () => (await lote(["base","base","base"], inicial)).forEach(registrar);
  if (vistos.some(s => s.size > 1)) await trio();
  const faltam = fita => fita.flatMap(({hash}, i) => vistos[i].has(hash) ? [] : [i]);
  for (const [k, fita] of alvos.entries()) {
    emitir({tipo:"amostra", nome:nomes[k], estadoSHA256:digest(fita), quadrosB:fita.map(q=>q.hash), ausentes:faltam(fita)});
  }
  if (alvos.some(fita => faltam(fita).length)) {
    emitir({tipo:"lote", paginas:3, quantidade:300, primeira:controles+1});
    for (let i=0;i<100;i++) await trio();
  }
  for (const [k, fita] of alvos.entries()) {
    emitir({tipo:"prova", nome:nomes[k], estadoSHA256:digest(fita), quadros:fita.length, controles, rgba:faltam(fita)});
  }
}
