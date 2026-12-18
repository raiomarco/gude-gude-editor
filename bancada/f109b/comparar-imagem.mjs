// Dois trios com uma base por trio e a barreira por quadro da R8c.
// Controles adicionais usam trios de páginas novas da base intacta.
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { conferir, novaCena, finalizarTrio } from "./captura.mjs";
const digest = fita => createHash("sha256").update(JSON.stringify(fita.map(q => q.estado))).digest("hex");
export async function compararImagem({tomar, nomes, emitir}) {
  const lote = async (ids, inicial, porteira=false) => {
    novaCena(ids.length, inicial);
    const fitas = await Promise.all(ids.map(id => tomar(id,porteira)));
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
  assert.equal(nomes.length,4);
  const [base,b,c] = await lote(["base",...nomes.slice(0,2)]);
  const inicial = base.map(q => q.hash);
  const [segunda,d,e] = await lote(["base",...nomes.slice(2)],inicial);
  const alvos=[b,c,d,e];
  assert.deepEqual(segunda.map(q=>q.estado),base.map(q=>q.estado));
  const vistos = inicial.map(() => new Set());
  let controles = 0;
  function registrar(fita) {
    assert.equal(digest(fita), digest(base.slice(0,fita.length)));
    const hashes = fita.map(q => q.hash);
    hashes.forEach((h,i) => vistos[i].add(h));
    emitir({tipo:"controle", tomada:++controles, estadoSHA256:digest(fita), hashes});
  }
  registrar(base);
  registrar(segunda);
  const trio = async (porteira=false) => (await lote(["base","base","base"], inicial, porteira)).forEach(registrar);
  if (vistos.some(s => s.size > 1)) await trio();
  const faltam = fita => fita.flatMap(({hash}, i) => vistos[i].has(hash) ? [] : [i]);
  for (const [k, fita] of alvos.entries()) {
    emitir({tipo:"amostra", nome:nomes[k], estadoSHA256:digest(fita), quadrosB:fita.map(q=>q.hash), ausentes:faltam(fita)});
  }
  if (alvos.some(fita => faltam(fita).length)) {
    const porteira = base.length!==57 && alvos.flatMap(faltam).every(i=>i<=3);
    emitir({tipo:"lote", porteira, estadoPrefixo:digest(base.slice(0,4)), paginas:3, quantidade:300, primeira:controles+1});
    for (let i=0;i<100;i++) await trio(porteira);
  }
  for (const [k, fita] of alvos.entries()) {
    emitir({tipo:"prova", nome:nomes[k], estadoSHA256:digest(fita), quadros:fita.length, controles, rgba:faltam(fita)});
  }
}
