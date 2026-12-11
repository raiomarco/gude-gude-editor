import assert from "node:assert/strict";

export async function compararImagem({ tomar, nomes, emitir, minimo, rtx, bloqueadas, tomarAbertura }) {
  const base = await tomar("base");
  assert(base.length > 0);
  const hashes = base.map(() => new Map());
  let controles = 0, aberturas = 0;
  function registrar(quadros) {
    assert.deepEqual(quadros.map(q => q.estado), base.map(q => q.estado), "Estado ou câmera divergiu no A/A");
    for (const [i, { hash }] of quadros.entries()) {
      assert.match(hash, /^[0-9a-f]{64}$/);
      hashes[i].set(hash, (hashes[i].get(hash) ?? 0) + 1);
    }
    controles++;
    aberturas++;
    emitir({ tipo: "controle", tomada: controles, hashes: quadros.map(q => q.hash) });
  }
  async function registrarAbertura() {
    const quadro = await tomarAbertura();
    assert.equal(quadro.estado, base[0].estado, "A câmera da abertura divergiu no A/A");
    assert.match(quadro.hash, /^[0-9a-f]{64}$/);
    const controlesDaAbertura = hashes[0];
    controlesDaAbertura.set(quadro.hash, (controlesDaAbertura.get(quadro.hash) ?? 0) + 1);
    emitir({ tipo: "controle-abertura", tomada: ++aberturas, hash: quadro.hash });
  }
  registrar(base);
  registrar(await tomar("base"));
  while (aberturas < minimo) {
    if (tomarAbertura) await registrarAbertura();
    else registrar(await tomar("base"));
  }

  for (const nome of nomes) {
    if (bloqueadas.has(nome)) continue;
    const alvo = await tomar(nome);
    const indices = Array.from({ length: Math.max(alvo.length, base.length) }, (_, i) => i);
    const estados = indices.filter(i => alvo[i]?.estado !== base[i]?.estado);
    const ausentes = () => indices.filter(i => !hashes[i]?.has(alvo[i]?.hash));
    if (!estados.length && rtx) {
      const faltam = () => ausentes().filter(i => (i === 0 ? aberturas : controles) < 300);
      const repetir = async () => {
        if (tomarAbertura && faltam().every(i => i === 0)) await registrarAbertura();
        else registrar(await tomar("base"));
      };
      if (hashes.some(h => h.size > 1) && faltam().length) {
        for (let i = 0; i < 30 && faltam().length; i++) await repetir();
      }
      while (faltam().length) await repetir();
    }
    const rgba = ausentes();
    emitir({ tipo: "prova", nome, quadros: alvo.length, controles, aberturas, estados, rgba,
      variantes: hashes.flatMap((h, i) => h.size > 1 ? [[i, Object.fromEntries(h)]] : []),
      quadrosB: alvo.map(q => q.hash) });
    if (estados.length || rgba.length) bloqueadas.add(nome);
  }
}
