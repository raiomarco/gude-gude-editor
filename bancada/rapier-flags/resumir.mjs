import { readFileSync } from "node:fs";

const arquivos = process.argv.slice(2);
if (!arquivos.length) throw new Error("Informe os JSONLs de medição.");
const mediana = (valores) => {
  const ordem = [...valores].sort((a, b) => a - b);
  if (!ordem.length) return null;
  const meio = Math.floor(ordem.length / 2);
  return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
};

for (const arquivo of arquivos) {
  const tomadas = readFileSync(arquivo, "utf8").trim().split("\n").map(JSON.parse);
  for (const pista of ["cima4", "cima3", "funis"]) {
    const linhas = tomadas.filter(x => x.pista === pista && x.resultado);
    const controles = linhas.filter(x => x.variante === "A");
    const comparar = (a, variante) => linhas.find(x =>
      x.rodada === a.rodada && x.grupo === a.grupo && x.variante === variante);
    const media = (x) => x.resultado.ms_passo_med;
    const ruido = controles.flatMap(a => {
      const aa = comparar(a, "AA");
      return aa ? [100 * (media(aa) / media(a) - 1)] : [];
    });
    const variantes = [...new Set(linhas.map(x => x.variante))];
    const resultados = variantes.map(variante => {
      const grupo = linhas.filter(x => x.variante === variante);
      const ganhos = grupo.flatMap(b => {
        const a = comparar(b, "A"), aa = comparar(b, "AA");
        return a && aa && !["A", "AA"].includes(variante)
          ? [100 * (1 - media(b) / ((media(a) + media(aa)) / 2))]
          : [];
      });
      return {
        variante, n: grupo.length, mediaMediana: mediana(grupo.map(media)),
        p50Mediano: mediana(grupo.map(x => x.resultado.p50)),
        p99Mediano: mediana(grupo.map(x => x.resultado.p99)),
        ganhoMediano: mediana(ganhos), ganhos,
      };
    });
    console.log(JSON.stringify({
      arquivo, pista, resultados, ruido,
      aaMedianaAbsoluta: mediana(ruido.map(Math.abs)),
      aaMaximoAbsoluto: ruido.length ? Math.max(...ruido.map(Math.abs)) : null,
      ocupacoesAcima30: linhas.filter(x => x.cpuOcupada > 30).length,
      assinaturas: [...new Set(linhas.map(x => x.resultado.assinatura))],
    }));
  }
}
