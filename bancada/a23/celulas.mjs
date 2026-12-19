// uso: node celulas.mjs <repo> <pista>  — criarMundo frio (ms CPU) + hash das células
import { pathToFileURL } from "node:url"; import path from "node:path"; import { readFileSync } from "node:fs"; import { createHash } from "node:crypto";
const repo = path.resolve(process.argv[2]), id = process.argv[3];
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const B = await imp("blocos.js"), F = await imp("fisica.js");
const def = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id] : JSON.parse(readFileSync(new URL(`./estresse/${id}.json`, import.meta.url), "utf8"));
const an = B.montarPista(def, { quantas: 1000 });
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const a = cpu(); const mundo = F.criarMundo(RAPIER, an.pista, {}); const ms = cpu() - a;
const c = mundo.celulas; const h = createHash("sha1");
if (c) { h.update(Buffer.from(c.valores.buffer, c.valores.byteOffset, c.valores.byteLength)); h.update(JSON.stringify([c.x1, c.y1, c.nx, c.ny, c.dx, c.dy, c.colunas, c.vazio])); }
const g = (m) => createHash("sha1").update(JSON.stringify([...m])).digest("hex").slice(0, 8);
console.log(id, "criarMundo frio ms", ms.toFixed(0), "celulas", h.digest("hex").slice(0, 12), "grade", g(mundo.grade), g(mundo.gradeDosPisos || []));
