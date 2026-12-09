import fs from "node:fs";
const dados = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").map(JSON.parse);
const mediana = valores => {
  const a = valores.toSorted((x, y) => x - y), n = a.length;
  return n ? (a[n >> 1] + a[(n - 1) >> 1]) / 2 : null;
};
const campos = ["intervalo", "fisica", "motor", "pas", "desenho", "raster", "composicao", "callback", "gc"];
const resumir = amostras => Object.fromEntries(campos.map(k => [k, mediana(amostras.map(q => q[k]))]));
for (const caso of new Set(dados.map(t => t.caso))) {
  for (const id of ["controles", "candidata"]) {
    const tomadas = dados.filter(t => t.caso === caso && (t.id === "candidata") === (id === "candidata"));
    const cauda = tomadas.flatMap(t => t.cauda);
    const quadros = tomadas.flatMap(t => t.medidas);
    const passos = caso.startsWith("tudo-caro") ? [1, 13, 37, 61] : [1, 2];
    console.log(JSON.stringify({
      caso, id, tomadas: tomadas.length, quadros: quadros.length, cauda: cauda.length,
      medianaP95: mediana(tomadas.map(t => t.p95)), passosDoMaiorIntervalo: tomadas.map(t => t.cauda[0].passo),
      doisOuMaisPassos: tomadas.reduce((s, t) => s + t.peloMenosDoisPassos, 0),
      medianaQuadros: resumir(quadros), medianaCaudaSemPassoUm: resumir(cauda.filter(q => q.passo !== 1)),
      passosMedidos: passos.map(passo => {
        const qs = quadros.filter(q => q.passo === passo);
        return {
          passo, amostras: qs.length, naCauda: cauda.filter(q => q.passo === passo).length,
          mediana: resumir(qs),
          custoCortes: mediana(qs.flatMap(q => q.cortes.map(c => c.ms))),
          intervaloMinMax: qs.length ? [Math.min(...qs.map(q => q.intervalo)), Math.max(...qs.map(q => q.intervalo))] : [],
        };
      }),
    }));
  }
}
