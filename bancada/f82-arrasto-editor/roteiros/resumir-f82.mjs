import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const ler = nome => {
  const raw = readFileSync(nome);
  return (nome.endsWith(".gz") ? gunzipSync(raw) : raw).toString().trim().split("\n").filter(Boolean).map(linha => JSON.parse(linha));
};
const mediana = valores => {
  const v = [...valores].sort((a, b) => a - b), i = Math.floor(v.length / 2);
  return v.length % 2 ? v[i] : (v[i - 1] + v[i]) / 2;
};
const meia = (a, b) => (a + b) / 2;

for (const nome of process.argv.slice(2)) {
  const entradas = ler(nome);
  const grupos = Object.groupBy(entradas.filter(t => t.tipo === "tempo" || (t.tipo === "tomada" && t.par != null)), t => t.caso.acao ?? t.caso.nome);
  console.log(nome);
  for (const erro of entradas.filter(t => t.tipo === "erro")) console.log("erro", erro.caso?.nome, erro.erro);
  for (const [grupo, tomadas] of Object.entries(grupos)) {
    const pares = Object.values(Object.groupBy(tomadas, t => t.par)).map(t => Object.fromEntries(t.map(a => [a.lado ?? a.id, a])));
    const completos = pares.filter(p => p.base && p.aa && p.candidata);
    for (const metrica of ["fps", "p95"]) {
      const resultados = completos.map(({ base, aa, candidata }) => {
        const valor = t => t[metrica] ?? (metrica === "p95" ? t.raf?.p95 : undefined);
        const a = valor(base), b = valor(aa), c = valor(candidata);
        if (![a, b, c].every(Number.isFinite) || a + b === 0) return null;
        const controle = meia(a, b);
        return { controle, c, delta: 100 * (c - controle) / controle, aa: 100 * Math.abs(a - b) / controle };
      }).filter(Boolean);
      if (!resultados.length) continue;
      const estatisticas = Object.fromEntries(["controle", "c", "delta", "aa"].map(k => [k, +mediana(resultados.map(r => r[k])).toFixed(2)]));
      const sentidoDaPiora = metrica === "fps" ? -1 : 1;
      const recuos = resultados.filter(r => sentidoDaPiora * r.delta > r.aa).length;
      console.log(JSON.stringify({ grupo, metrica, pares: resultados.length, ...estatisticas,
        minimo: +Math.min(...resultados.map(r => r.delta)).toFixed(2),
        maximo: +Math.max(...resultados.map(r => r.delta)).toFixed(2), recuos }));
    }
  }
  const imagens = entradas.filter(t => t.tipo === "imagem");
  if (imagens.length) {
    const fases = {};
    for (const t of imagens) for (const [i, q] of t.candidato.entries()) {
      const contagem = fases[q.fase] ??= { iguais: 0, total: 0 };
      contagem.total++;
      if (!t.diffs.includes(i)) contagem.iguais++;
    }
    console.log(JSON.stringify({ casos: imagens.length, fases, instaveis: imagens.filter(t => t.instaveis.length).map(t => ({ caso: t.caso.nome, quadros: t.instaveis })) }));
  }
}
