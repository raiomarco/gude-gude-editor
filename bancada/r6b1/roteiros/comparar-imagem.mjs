import assert from "node:assert/strict";

export async function compararImagem({ tomar, nomes, emitir, minimo, rtx, bloqueadas }) {
  const base = await tomar("base");
  assert(base.length > 0);
  const hashes = base.map(() => new Map());
  let controles = 0;
  function registrar(quadros) {
    assert.deepEqual(quadros.map(q => q.estado), base.map(q => q.estado), "Estado ou câmera divergiu no A/A");
    for (const [i, { hash }] of quadros.entries()) {
      assert.match(hash, /^[0-9a-f]{64}$/);
      hashes[i].set(hash, (hashes[i].get(hash) ?? 0) + 1);
    }
    controles++;
    emitir({ tipo: "controle", tomada: controles, hashes: quadros.map(q => q.hash) });
  }
  registrar(base);
  while (controles < minimo) registrar(await tomar("base"));

  for (const nome of nomes) {
    if (bloqueadas.has(nome)) continue;
    const alvo = await tomar(nome);
    assert.equal(alvo.length, base.length, nome + " — número de quadros");
    const estados = alvo.flatMap((q, i) => q.estado !== base[i].estado ? [i] : []);
    const ausentes = () => alvo.flatMap((q, i) => hashes[i].has(q.hash) ? [] : [i]);
    if (!estados.length && rtx) {
      if (hashes.some(h => h.size > 1) && ausentes().length) {
        const limite = controles + 30;
        while (controles < limite && ausentes().length) registrar(await tomar("base"));
      }
      while (controles < 300 && ausentes().length) registrar(await tomar("base"));
    }
    const rgba = ausentes();
    emitir({ tipo: "prova", nome, quadros: alvo.length, controles, estados, rgba,
      variantes: hashes.flatMap((h, i) => h.size > 1 ? [[i, Object.fromEntries(h)]] : []),
      quadrosB: alvo.map(q => q.hash) });
    if (estados.length || rgba.length) bloqueadas.add(nome);
  }
}
