// Só a base. Reancora a câmera e o estado na tomada completa da série original.
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { conferir, novaCena } from "./captura.mjs";

export async function compararImagem({ tomar, emitir, prefixo }) {
  const { estado, fim, paginas, total, quadroInicial } = JSON.parse(process.env.F111_CONTROLE);
  novaCena();
  const inicial = await tomar("base");
  const digest = q => createHash("sha256").update(JSON.stringify(q.map(x => x.estado))).digest("hex");
  assert.equal(digest(inicial), estado);
  assert.equal(inicial.length, quadroInicial.length);
  const salvar = q => {
    for (const [i, x] of q.entries()) {
      const mudou = x.hash !== quadroInicial[i] || x.hash !== inicial[i].hash;
      conferir(x.hash, mudou);
      if (mudou) conferir(inicial[i].hash, true);
    }
  };
  salvar(inicial);
  const recorte = prefixo ? inicial.slice(0, fim + 1) : inicial;
  const esperado = digest(recorte);
  emitir({tipo:"ancora", total, paginas, estado, esperado, tamanho:recorte.length, hashes:inicial.map(x=>x.hash)});
  for (let i = 0; i < total; i += paginas) {
    const lote = await Promise.all(Array.from({length:paginas}, () => prefixo ? prefixo(fim) : tomar("base")));
    for (const q of lote) salvar(q);
    for (const [j,q] of lote.entries()) {
      assert.deepEqual(q.map(x=>x.estado),recorte.map(x=>x.estado));
      emitir({tipo:"controle", tomada:i+j+1, parcial:q.length<inicial.length,
        estadoSHA256:digest(q), hashes:q.map(x=>x.hash)});
    }
  }
}
