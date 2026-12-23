// F149: a candidata contra as origin/pr/* e as v297/* em voo. uso (depois de git fetch origin): node bancada/f149/mesclas.mjs
// Compara com a mescla da própria v2.97: só conta como nosso o conflito que ela sozinha não tem.
import { spawnSync } from "node:child_process";
import { REFS } from "./arvores.mjs";
const git = (...a) => spawnSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const refs = git("for-each-ref", "--format=%(refname:short)", "refs/remotes/origin/pr", ...["setas-reuso", "biblioteca-uma", "montagem-guardada", "lados-perto", "grade-folga"].map((x) => "refs/remotes/origin/v297/" + x)).stdout.trim().split("\n");
const conflitos = (a, b) => { const r = git("merge-tree", "--write-tree", a, b), t = r.stdout.split("\n")[0], fs = [...new Set(r.stdout.split("\n").filter((l) => /^\d{6} [0-9a-f]+ [123]\t/.test(l)).map((l) => l.split("\t")[1]))]; return { n: Object.fromEntries(fs.map((f) => [f, (git("show", `${t}:${f}`).stdout.match(/^<<<<<<< /gm) || []).length])), codigo: r.status }; };
let limpas = 0, velhas = 0, novas = 0;
for (const r of refs) {
  const v = conflitos(r, REFS.V), c = conflitos(r, REFS.C);
  if (c.codigo === 0) limpas++; else if (JSON.stringify(v.n) === JSON.stringify(c.n)) { velhas++; console.log(`${r}: já conflita com a v2.97, e a candidata não acrescenta (${JSON.stringify(c.n)})`); } else { novas++; console.log(`${r}: CONFLITO NOSSO: v2.97 ${JSON.stringify(v.n)}, candidata ${JSON.stringify(c.n)}`); }
}
console.log(JSON.stringify({ refs: refs.length, limpas, jaConflitavamComV297: velhas, conflitosNossos: novas }));
process.exit(novas ? 1 : 0);
