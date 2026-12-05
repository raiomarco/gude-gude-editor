// Cruza os maiores passos da sonda com as amostras do --cpu-prof.
import fs from "node:fs";

const [arquivoDaSonda, arquivoDoPerfil] = process.argv.slice(2);
const sonda = JSON.parse(fs.readFileSync(arquivoDaSonda, "utf8"));
const perfil = JSON.parse(fs.readFileSync(arquivoDoPerfil, "utf8"));
const nos = new Map(perfil.nodes.map((n) => [n.id, n]));
const deslocamento = sonda.relogio.monotonicMs - sonda.relogio.performanceMs;
let relogio = perfil.startTime / 1000 - deslocamento;
const tempos = perfil.timeDeltas.map((dt) => relogio += dt / 1000);
const top = (m, n) => Object.fromEntries([...m].sort((a, b) => b[1] - a[1]).slice(0, n));
const somar = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);

const linhas = new Map();
for (const n of perfil.nodes) {
  if (n.callFrame.functionName !== "passo" || !n.callFrame.url.endsWith("/fisica.js")) continue;
  for (const { line, ticks } of n.positionTicks ?? []) somar(linhas, line, ticks);
}
const picos = sonda.tempos.toSorted((a, b) => b.ms - a.ms).slice(0, 10).map((passo) => {
  const folhas = new Map();
  for (let i = 0; i < perfil.samples.length; i++) {
    if (tempos[i] < passo.inicio || tempos[i] > passo.fim) continue;
    const f = nos.get(perfil.samples[i]).callFrame;
    somar(folhas, `${f.functionName || "(anônima)"} ${f.url.split("/").at(-1)}:${f.lineNumber + 1}`, perfil.timeDeltas[i] / 1000);
  }
  const gc_ms = sonda.gc.reduce((soma, gc) => soma + Math.max(0, Math.min(gc.fim, passo.fim) - Math.max(gc.inicio, passo.inicio)), 0);
  return { ...passo, gc_ms, folhas_ms: top(folhas, 6) };
});
console.log(JSON.stringify({ assinatura: sonda.assinatura, linhasDoPasso: [...linhas].sort((a, b) => b[1] - a[1]).slice(0, 15), picos }, null, 2));
