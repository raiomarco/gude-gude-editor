import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [pasta, sha] = process.argv.slice(2);
const v29 = "a174470d51e4f44d5e3caeb6bd2ff93d963ee6b9";
const anterior = "b0408a664ca9bb97fdaac4adc48465f0fdafe2be";
const pastaImagem = join(pasta, "prova/f81/evidencias");
const jsonl = arquivo => readFileSync(arquivo, "utf8").trim().split("\n").map(JSON.parse);
const lerImagem = nome => jsonl(join(pastaImagem, nome + ".jsonl"));
const soma = lista => lista.reduce((total, t) => total + t.quadros, 0);
const matriz = [];

function raster(ambiente) {
  assert.match(ambiente.renderer, /SwiftShader/i);
  assert.equal(ambiente.canvas, "disabled_software");
  assert.equal(ambiente.raster, "disabled_software");
}

const fisica = [0, 1].map(worker => {
  let iguais = 0;
  for (const sufixo of ["", "-extra", "-estresse", "-queda", "-botao-e-porta"]) {
    const log = readFileSync(join(pasta, `fisica-w${worker}${sufixo}.log`), "utf8");
    assert.match(log, /^OK: tudo idêntico/m);
    iguais += [...log.matchAll(/^IGUAL\s/gm)].length;
  }
  assert.equal(iguais, 44);
  return iguais;
});
for (const dpr of [1, 2]) {
  const [ambiente, ...fitas] = lerImagem(`r5-software-${dpr}-pixel`);
  raster(ambiente);
  assert.equal(ambiente.base, v29);
  assert.equal(fitas.length, 12);
  for (const worker of [false, true]) {
    const resultados = fitas.filter(t => t.worker === worker);
    assert.equal(resultados.length, 6);
    assert.equal(soma(resultados), 214);
    for (const fita of resultados) {
      assert.equal(fita.tipo, "prova");
      assert.equal(fita.sha, sha);
      assert(fita.controle && !fita.rgba.length && !fita.estados.length);
      assert.equal(fita.cameras.length, fita.quadros);
      assert.deepEqual(fita.cameras, fita.camerasB);
    }
    const cortes = [];
    for (const custo of [2, 9]) {
      const [ambienteControle, ...referencias] = lerImagem(`extra-b-w0-${custo}`);
      const [ambienteCortes, ...tomadas] = lerImagem(`extra-b-w${Number(worker)}-${custo}`);
      for (const ambiente of [ambienteControle, ambienteCortes]) {
        raster(ambiente);
        assert.equal(ambiente.v27, v29);
        assert.equal(ambiente.candidata, sha);
      }
      const resultados = tomadas.filter(t => t.caso?.dpr === dpr);
      assert.equal(resultados.length, 2);
      for (const tomada of resultados) {
        const ref = referencias.find(r => r.caso?.nome === tomada.caso.nome);
        assert(ref.aa.length >= 1 && ref.aa.every(a => a.aberturaIgual && !a.rgba.length && !a.estados.length));
        assert.equal(tomada.custo, custo);
        assert.equal(tomada.quadros, 93);
        assert.equal(new Set(tomada.cortes.map(c => c.id)).size, 6);
        assert.deepEqual(tomada.cortes, ref.cortes);
        assert.equal(tomada.camerasPintadas.length, tomada.quadros);
        assert(tomada.camerasPintadas.every(cam => cam.length === 3 && cam.every(Number.isFinite)));
        assert.deepEqual(tomada.camerasPintadas, ref.camerasOriginais);
        assert.deepEqual(tomada.hashes.candidata ?? tomada.hashes, ref.hashes.v27);
        assert(ref.variantesPrimeiro.includes(tomada.abertura ?? tomada.candidata.primeira));
      }
      cortes.push({ custo, quadros: soma(resultados) });
    }
    matriz.push({ dpr, worker, fluxo: soma(resultados), cortes, rgbaDiferente: 0, cameraIgual: true });
  }
}

const [ambienteFPS, ...fps] = lerImagem("r5-software-1-tempo");
raster(ambienteFPS);
assert.equal(fps.length, 3);
const amostras = fps.map(t => {
  assert.equal(t.tipo, "tempo");
  assert.equal(t.revisoes.base, v29);
  assert.equal(t.revisoes["worker-anterior"], anterior);
  assert.equal(t.revisoes["worker-testar"], sha);
  const { A, A2, B0, B } = t.resultados;
  assert([A, A2, B0, B].every(r => r.fps > 0 && !r.erro && !r.pausou));
  const diferenca = (n, d) => 100 * (n.fps / d.fps - 1);
  return { par: t.par, A: A.fps, A2: A2.fps, B0: B0.fps, B: B.fps,
    aa: Math.abs(diferenca(A2, A)), candidatoContraV29: diferenca(B, A),
    anteriorContraV29: diferenca(B0, A), candidatoContraAnterior: diferenca(B, B0) };
});
const mediana = chave => amostras.map(t => t[chave]).sort((a, b) => a - b)[1];
const medidas = Object.keys(amostras[0]).filter(k => k !== "par");
console.log(JSON.stringify({
  revisao: sha, v29, anterior, fisica, matriz, fps: {
    amostras, medianas: Object.fromEntries(medidas.map(k => [k, mediana(k)])),
  },
}, null, 2));
