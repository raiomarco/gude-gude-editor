import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const [pasta] = process.argv.slice(2);
const parcial = process.env.F89_EXIGIR === "parcial";
const provas = path.join(pasta, "prova/f81/evidencias");
const ler = nome => {
  const arquivo = path.join(provas, nome);
  return existsSync(arquivo) ? readFileSync(arquivo, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse) : [];
};
const lerFisica = worker => ["", "-extra", "-estresse", "-queda", "-botao-e-porta"].map(
  sufixo => {
    const arquivo = path.join(pasta, `fisica-w${worker}${sufixo}.log`);
    return existsSync(arquivo) ? readFileSync(arquivo, "utf8") : "";
  }).join("\n");
const iguais = log => [...log.matchAll(/^IGUAL\s/gm)].length;
const matriz = [];
for (const raster of ["rtx", "software"]) {
  for (const dpr of [1, 2]) {
    const r5 = ler(`r5-${raster}-${dpr}-pixel.jsonl`);
    for (const worker of [0, 1]) {
      const lerCortes = w => [2, 9].flatMap(custo => ler(`extra-${raster === "software" ? "b" : raster}-w${w}-${custo}.jsonl`))
        .filter(t => t.caso?.dpr === dpr && ["tomada", "revalidacao", "erro"].includes(t.tipo));
      const cortes = parcial && raster === "rtx" ? [] : lerCortes(worker);
      const chave = t => `${t.custo}/${t.caso.nome}`;
      const ref = new Map(lerCortes(0).filter(t => t.tipo === "tomada").map(t => [chave(t), t]));
      const fitas = r5.filter(t => t.tipo === "prova" && t.worker === Boolean(worker));
      const qtd = (lista, teste) => lista.filter(teste).length;
      const total = lista => lista.reduce((s, t) => s + (t.quadros ?? 0), 0);
      const falhasR5 = r5.filter(t => t.tipo === "erro" && (t.worker === undefined || t.worker === Boolean(worker)));
      const falhasCortes = cortes.filter(t => t.tipo === "erro");
      const rgbaR5 = fitas.reduce((s, t) => s + t.rgba.length, 0);
      const rgbaCortes = cortes.reduce((s, t) => s + (t.candidata?.rgba.length ?? t.rgba?.length ?? 0), 0);
      const camerasR5 = fitas.every(t => Array.isArray(t.cameras) && t.cameras.length === t.quadros &&
        JSON.stringify(t.cameras) === JSON.stringify(t.camerasB));
      const camerasF85 = cortes.length > 0 && cortes.every(t => Array.isArray(t.camerasPintadas) && t.camerasPintadas.length === t.quadros &&
          JSON.stringify(t.camerasPintadas) === JSON.stringify(ref.get(chave(t))?.camerasOriginais));
      const controleR5 = fitas.every(t => t.controle);
      const aA = cortes.every(t => {
        const controles = ref.get(chave(t))?.aa ?? [];
        return controles.length >= 1 && controles.every(r => r.aberturaIgual && !r.rgba.length && !r.estados.length);
      });
      const estadosR5 = fitas.reduce((s, t) => s + t.estados.length, 0);
      const outrosEstados = cortes.reduce((s, t) => s + (t.candidata?.estados?.length ?? t.fisica?.length ?? 0), 0);
      const aberturasIguais = qtd(cortes, t => t.candidata?.aberturaIgual ?? t.aberturaIgual);
      matriz.push({ raster, dpr, worker, fitas: fitas.length, quadrosR5: total(fitas), rgbaR5,
        quadrosCortes: total(cortes), rgbaCortes, aberturasIguais,
        cortes: cortes.reduce((s, t) => s + (t.cortes?.length ?? 0), 0),
        camerasR5, estadosR5, controleR5, camerasF85, aA, outrosEstados, falhasR5: falhasR5.map(t => t.erro), falhasCortes: falhasCortes.map(t => t.erro) });
    }
  }
}
const fps = ler("r5-software-1-tempo.jsonl").filter(t => t.tipo === "tempo");
const mediana = valores => valores.slice().sort((a, b) => a - b)[Math.floor(valores.length / 2)];
const med = campo => mediana(fps.map(t => t.resultados[campo].fps));
const resultado = {
  fisica: [0, 1].map(modo => iguais(lerFisica(modo))),
  situacaoF85RTX: parcial ? "pendente da placa" : "ver matriz",
  matriz,
  fps: { pares: fps.length, antes: med("A"), depois: med("B"),
    ganhoPareado: mediana(fps.map(({ resultados: { A, B } }) => 100 * (B.fps / A.fps - 1))),
    variacaoAA: mediana(fps.map(({ resultados: { A, A2 } }) => 100 * Math.abs(A2.fps / A.fps - 1))),
    completo: fps.length === 3 && fps.every(t => Object.values(t.resultados).every(r => !r.erro && !r.pausou)) },
};
console.log(JSON.stringify(resultado, null, 2));
if (["1", "parcial"].includes(process.env.F89_EXIGIR)) {
  assert.deepEqual(resultado.fisica, [44, 44]);
  assert(resultado.fps.completo);
  for (const linha of matriz) {
    assert(linha.fitas === 6 && linha.quadrosR5 > 150 && linha.rgbaR5 === 0);
    assert(linha.camerasR5 && linha.controleR5 && !linha.estadosR5 && !linha.falhasR5.length);
    if (parcial && linha.raster === "rtx") continue;
    assert(linha.quadrosCortes === 372 && linha.rgbaCortes === 0 && linha.aberturasIguais === 4 && linha.cortes === 24);
    assert(linha.camerasF85 && linha.aA && !linha.outrosEstados);
    assert(!linha.falhasR5.length && !linha.falhasCortes.length);
  }
}
