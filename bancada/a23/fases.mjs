// uso: node fases.mjs <repo> [repeticoes]  — CPU (user+sys) de cada fase da entrada no Testar, em Node.
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFileSync } from "node:fs";
const repo = path.resolve(process.argv[2]);
const N = Number(process.argv[3] || 7);
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const B = await imp("blocos.js"), F = await imp("fisica.js");
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const casos = { cima4: B.PISTAS_OFICIAIS.cima4 };
for (const id of ["tudo-caro", "canhoes-198", "longa", "funis"]) casos[id] = JSON.parse(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url), "utf8"));
for (const [id, def] of Object.entries(casos)) {
  const t = { montar: [], criar: [], largar: [], heapMiB: [] };
  for (let i = 0; i < N + 1; i++) {
    let a = cpu();
    const an = B.montarPista(def, { quantas: 1000 });
    const m = cpu() - a;
    if (!an.ok) { console.log(id, "erro", an.erros.map((e) => e.texto).join("|")); break; }
    a = cpu();
    const sim = F.criarSimulacao(RAPIER, an.pista, { quantas: 200, semente: 123456789 });
    const c = cpu() - a;
    if (i) { t.montar.push(m); t.criar.push(c); t.heapMiB.push(process.memoryUsage().heapUsed / 1048576); }
    F.liberar(sim);
  }
  if (t.montar.length) console.log(id, JSON.stringify({ montarPista: +med(t.montar).toFixed(1), criarSimulacao: +med(t.criar).toFixed(1), heapMiB: +med(t.heapMiB).toFixed(0) }));
}
