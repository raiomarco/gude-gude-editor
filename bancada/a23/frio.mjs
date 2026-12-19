// uso: node frio.mjs <repo> <pista> — fases COLD (processo novo) da entrada no Testar; imprime 1 linha JSON
import { pathToFileURL } from "node:url";
import path from "node:path";
import { readFileSync } from "node:fs";
const repo = path.resolve(process.argv[2]); const id = process.argv[3];
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const r = {}; let a = cpu();
const lap = (k) => { const n = cpu(); r[k] = +(n - a).toFixed(0); a = n; };
const blocos = await imp("blocos.js"), F = await imp("fisica.js"); lap("importarModulos");
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init(); lap("rapierInit");
const def = blocos.ehOficial(id) ? blocos.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url), "utf8"));
const an = blocos.montarPista(def, { quantas: 1000 }); lap("montarPista");
const mundo = F.criarMundo(RAPIER, an.pista, {}); lap("criarMundo");
const sim = F.colocarBolinhas(mundo, { quantas: 200, semente: 123456789 }); lap("colocarBolinhas");
F.largar(sim); for (let i = 0; i < 30; i++) F.passo(sim); lap("30passos");
console.log(id, JSON.stringify(r));
