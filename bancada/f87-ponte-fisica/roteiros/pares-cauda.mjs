import fs from "node:fs";
const ler = f => fs.readFileSync(f, "utf8").trim().split("\n").map(JSON.parse);
const [arquivoTraces, arquivoTomadas, modo] = process.argv.slice(2);
const traces = ler(arquivoTraces), tomadas = ler(arquivoTomadas);
const ids = ["base", "candidata", "aa"];
for (const caso of new Set(traces.map(t => t.caso))) {
  for (const par of new Set(traces.filter(t => t.caso === caso).map(t => t.par))) {
    const l = ids.map(id => traces.find(t => t.caso === caso && t.par === par && t.id === id));
    const passos = modo === "cauda" ? [...new Set(l.flatMap(t => t.cauda.map(q => q.passo)))].sort((a, b) => a - b)
      : caso.startsWith("tudo") ? [1, 13, 37, 61] : [1, 2];
    for (const passo of passos) {
      const a = l.map(t => t.medidas.find(q => q.passo === passo));
      if (a.some(q => !q)) continue;
      const tempos = a.map(q => q.intervalo);
      const [base, candidata, aa] = tempos, controle = (base + aa) / 2;
      console.log(JSON.stringify({
        caso, par, passo, tempos,
        maiorPercentual: 100 * (candidata - controle) / controle,
        ruido: 100 * Math.abs(aa - base) / controle,
        motor: a.map(q => q.motor),
        fisica: a.map(q => q.fisica),
        pas: a.map(q => q.pas),
        desenho: a.map(q => q.desenho),
        corte: a.map(q => q.cortes),
        camera: a.map((q, i) => tomadas.find(t => t.id === ids[i] && t.par === par && t.caso?.nome === caso).quadros[q.quadro].cam),
      }));
    }
  }
}
