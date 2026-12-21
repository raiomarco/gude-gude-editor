// resume brutos.jsonl: por modo e pista, mediana por versão e ganho pareado (M = média de A e A2 na rodada; ganho = 100 (M − cand)/M; A/A = 100 |A − A2|/M)
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
const dir = homedir() + "/gude-f116-ganho";
const L = readFileSync(dir + "/brutos.jsonl", "utf8").split("\n").filter(Boolean).map(JSON.parse);
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
const f = (v, d = 1) => Number.isFinite(v) ? v.toFixed(d).replace(".", ",") : "—";
const valor = { mundo: ["frio", "quente", "gradeFrio", "gradeQuente"], testar: ["cliqueAteFisicaPronta", "gradeNoTestar"], setas: ["frio", "quente"] };
const cand = { mundo: "G", testar: "G", setas: "S" };
const linhas = ["| Modo | Pista | Medida | Rodadas | A (mediana) | A′ | Candidata | Ganho (mediana) | A/A | Favoreceram |", "|---|---|---|---:|---:|---:|---:|---:|---:|---:|"];
const mhz = [], loads = [];
for (const modo of ["mundo", "testar", "setas"]) for (const pista of [...new Set(L.filter((x) => x.modo === modo).map((x) => x.pista))]) for (const medida of valor[modo]) {
  const v = L.filter((x) => x.modo === modo && x.pista === pista && x.valida);
  const por = {}; for (const x of v) (por[x.rodada] ||= {})[x.rot] = x[medida];
  const R = Object.values(por).filter((r) => r.A != null && r.A2 != null && r[cand[modo]] != null);
  if (!R.length) continue;
  const ganhos = R.map((r) => { const M = (r.A + r.A2) / 2; return 100 * (M - r[cand[modo]]) / M; });
  const aa = R.map((r) => { const M = (r.A + r.A2) / 2; return 100 * Math.abs(r.A - r.A2) / M; });
  linhas.push(`| ${modo} | ${pista} | ${medida} | ${R.length} | ${f(med(R.map((r) => r.A)))} | ${f(med(R.map((r) => r.A2)))} | ${f(med(R.map((r) => r[cand[modo]])))} | ${f(med(ganhos))}% | ${f(med(aa))}% | ${ganhos.filter((g) => g > 0).length}/${R.length} |`);
}
for (const x of L.filter((x) => x.valida)) { if (x.mhz?.med) mhz.push(x.mhz.med); if (x.load1) loads.push(x.load1.max); }
const desc = L.filter((x) => x.valida === false).length, ok = L.filter((x) => x.valida).length;
const ini = L.find((x) => x.inicio);
const cab = `# F116 · ganho A/B/A′ na v2.97 (CPU ${ini?.taxa ?? 4}×, perfil ${ini?.perfil ?? "?"}, ${ini?.versao ?? ""})\n\nTomadas válidas ${ok}, descartadas por load1 ≥ 10: ${desc}. load1 máximo nas válidas ${f(Math.max(...loads), 2)}; MHz mediano das CPUs 8–15 ${f(med(mhz), 0)}.\nGanho > 0 = a candidata é mais rápida que a média das duas medidas da base na mesma rodada. «Favoreceram» = rodadas com ganho > 0.\n\n`;
writeFileSync(dir + "/resumo.md", cab + linhas.join("\n") + "\n");
console.log(cab + linhas.join("\n"));
