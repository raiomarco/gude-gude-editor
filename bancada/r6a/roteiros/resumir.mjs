import { readFileSync } from "node:fs";
import { join } from "node:path";

const [raiz] = process.argv.slice(2);
const mediana = xs => {
  const ordenados = [...xs].sort((a, b) => a - b), i = Math.floor(xs.length / 2);
  return xs.length % 2 ? ordenados[i] : (ordenados[i - 1] + ordenados[i]) / 2;
};
const mostra = x => Number(x.toFixed(4));
for (const arquivo of ["checkpoint", "passo", "portais", "codificar", "avisos", "desenho", "ciclo", "worker"]) {
  let linhas;
  try {
    linhas = readFileSync(join(raiz, arquivo + ".jsonl"), "utf8").trim().split("\n").map(JSON.parse)
      .filter(q => q.par > 0);
  } catch (e) {
    if (e.code === "ENOENT") continue;
    throw e;
  }
  for (const [teste, tomadas] of Object.entries(Object.groupBy(linhas, q => q.teste))) {
    const lados = Object.keys(tomadas[0].dados).filter(lado => lado !== "A" && lado !== "A2");
    const campos = Object.keys(tomadas[0].dados.A).filter(campo => campo === "ms" || campo.endsWith("_ms"));
    for (const campo of campos) {
      const rodadas = tomadas.map(({ dados }) => {
        const controle = (dados.A[campo] + dados.A2[campo]) / 2;
        const variacao = Math.abs(dados.A[campo] - dados.A2[campo]);
        return { controle, variacao, dados };
      });
      for (const lado of lados) {
        const percent = fn => mediana(rodadas.map(q => 100 * fn(q) / q.controle));
        const delta = q => q.controle - q.dados[lado][campo];
        const provas = tomadas.filter(({ dados }) => dados.A.prova !== undefined && dados.A.prova === dados[lado].prova).length;
        console.log(JSON.stringify({ teste, campo, lado, n: rodadas.length,
          base: mostra(mediana(rodadas.map(q => q.controle))), candidata: mostra(mediana(rodadas.map(q => q.dados[lado][campo]))),
          aa: mostra(mediana(rodadas.map(q => q.variacao))), aaPct: mostra(percent(q => q.variacao)),
          ganhoPct: mostra(percent(delta)), pares: rodadas.filter(q => delta(q) > q.variacao).length, provas }));
      }
    }
  }
}
