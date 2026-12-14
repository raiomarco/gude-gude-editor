import { conferir, novaCena } from "./captura.mjs";
import assert from "node:assert/strict";

export async function compararImagem({ tomar, nomes, emitir, minimo, rtx, bloqueadas, tomarAbertura }) {
  novaCena();
  const base = await tomar("base");
  assert(base.length > 0);
  const hashes = base.map(() => new Map());
  let controles = 0, aberturas = 0;
  function registrar(quadros) {
    quadros.forEach(({hash,estado},i)=>{
      const diverge=hash!==base[i]?.hash || estado!==base[i]?.estado;
      conferir(hash,diverge);
      if (diverge && base[i]) conferir(base[i].hash,true);
    });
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
    if (quadro.hash !== base[0].hash) {
      conferir(quadro.hash, true); conferir(base[0].hash,true);
    }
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
    for (const i of indices) if (alvo[i]?.hash !== base[i]?.hash || alvo[i]?.estado !== base[i]?.estado) {
      if (base[i]) conferir(base[i].hash,true);
      if (alvo[i]) conferir(alvo[i].hash,true);
    }
    const estados = indices.filter(i => alvo[i]?.estado !== base[i]?.estado);
    const ausentes = () => indices.filter(i => !hashes[i]?.has(alvo[i]?.hash));
    if (ausentes().length || estados.length) {
      emitir({ tipo: "investigacao", nome, estados, controles, aberturas,
        ausentes: ausentes().map(i => [i, alvo[i]?.hash, [...(hashes[i] ?? [])]]) });
    }
    // Guardamos os dois RGBA antes de investigar. A série vai até 300
    // controles mesmo que a variante apareça já na primeira repetição.
    const faltam = ausentes();
    if (!estados.length && faltam.length) {
      if (tomarAbertura && faltam.every(i => i === 0)) {
        while (aberturas < 300) await registrarAbertura();
      } else {
        while (controles < 300) registrar(await tomar("base"));
      }
    }
    const rgba = ausentes();
    emitir({ tipo: "prova", nome, quadros: alvo.length, controles, aberturas, estados, rgba,
      variantes: hashes.flatMap((h, i) => h.size > 1 ? [[i, Object.fromEntries(h)]] : []),
      quadrosB: alvo.map(q => q.hash) });
    if (estados.length || rgba.length) bloqueadas.add(nome);
  }
}
