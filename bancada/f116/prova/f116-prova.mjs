// uso: node f116-prova.mjs grade <repoA> <repoB>  |  node f116-prova.mjs setas <repoA> <repoB>
// A = original, B = candidata. Compara, em todas as pistas de teste, o que criarMundo monta (grades) ou prepararSetas produz.
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
const [modo, ra, rb] = process.argv.slice(2);
const BANC = "/tmp/f116-ref/bancada";
const imp = (r, f) => import(pathToFileURL(path.join(path.resolve(r), f)).href);
const ids = ["cima1", "cima2", "cima3", "cima4",
  ...fs.readdirSync(`${BANC}/pistas-teste`).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)),
  ...fs.readdirSync(`${BANC}/pistas-estresse`).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5))];
function pistaDe(B, id) {
  const def = B.ehOficial(id) ? B.PISTAS_OFICIAIS[id]
    : JSON.parse(fs.readFileSync(`${BANC}/${fs.existsSync(`${BANC}/pistas-teste/${id}.json`) ? "pistas-teste" : "pistas-estresse"}/${id}.json`, "utf8"));
  return B.montarPista(def, { quantas: 1000 });
}
function canon(v, vistos = new Set()) {   // serialização estável: Map/Set em ordem de inserção, typed arrays, -0
  if (typeof v === "number") return Object.is(v, -0) ? "-0" : Number.isFinite(v) ? v : String(v);
  if (v === null || typeof v !== "object") return typeof v === "function" ? "fn" : v;
  if (vistos.has(v)) return "ciclo"; vistos.add(v);
  let r;
  if (v instanceof Map) r = { $map: [...v].map(([k, x]) => [canon(k, vistos), canon(x, vistos)]) };
  else if (v instanceof Set) r = { $set: [...v].map((x) => canon(x, vistos)) };
  else if (ArrayBuffer.isView(v)) r = { $ta: v.constructor.name, d: Array.from(v) };
  else if (Array.isArray(v)) r = v.map((x) => canon(x, vistos));
  else r = Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k], vistos)]));
  vistos.delete(v); return r;
}
const hash = (x) => { let h = 2166136261 >>> 0; const s = JSON.stringify(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0") + "/" + s.length; };
let falhas = 0, total = 0;
if (modo === "grade") {
  const RAPIER = (await imp(ra, "rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
  const [BA, BB, FA, FB] = [await imp(ra, "blocos.js"), await imp(rb, "blocos.js"), await imp(ra, "fisica.js"), await imp(rb, "fisica.js")];
  for (const id of ids) {
    const [aa, ab] = [pistaDe(BA, id), pistaDe(BB, id)];
    if (!aa.ok) { console.log("PULADA", id, aa.erros.map((e) => e.texto).join(" ").slice(0, 80)); continue; }
    const sa = FA.criarMundo(RAPIER, aa.pista), sb = FB.criarMundo(RAPIER, ab.pista);
    const grades = Object.keys(sa).filter((k) => sa[k] != null && typeof sa[k] === "object" && (sa[k] instanceof Map || ArrayBuffer.isView(sa[k]) || /^(grade|pontas|indice|lado|celulas)/i.test(k)));
    const campos = grades;
    const dif = [];
    for (const k of campos) { const ha = hash(canon(sa[k])), hb = hash(canon(sb[k])); if (ha !== hb) dif.push(`${k} ${ha} != ${hb}`); }
    const chk = grades.map((k) => `${k}:${sa[k] instanceof Map ? sa[k].size : "-"}`).join(" ");
    total++; if (dif.length) falhas++;
    if (id === ids[0]) console.log("campos comparados:", grades.join(","));
    console.log(dif.length ? "DIFERENTE" : "IGUAL    ", id.padEnd(22), `zonas ${aa.pista.zonas.length} pisos ${aa.pista.pisos?.length ?? 0} turbos ${aa.pista.turbos?.length ?? 0} paredes ${aa.pista.paredes.length}`, chk, dif.join("; "));
    FA.liberar?.(sa); FB.liberar?.(sb);
  }
} else {
  const [BA, BB, FA, FB] = [await imp(ra, "blocos.js"), await imp(rb, "blocos.js"), await imp(ra, "fisica.js"), await imp(rb, "fisica.js")];
  const ler = (r) => { const t = fs.readFileSync(path.join(r, "editor.js"), "utf8"); const m = /function prepararSetas\(\) \{[\s\S]*?\n\}\n/.exec(t); if (!m) throw new Error("prepararSetas não achada em " + r); return m[0]; };
  const montar = (r, B, F, analise) => new Function("$", "analise", "dentroDoPoligono", "direcoesDaPista", `let setas = []; ${ler(r)} return () => { prepararSetas(); return setas; };`)(() => ({ checked: true }), analise, B.dentroDoPoligono, F.direcoesDaPista);
  console.log("fonte A == fonte B?", ler(path.resolve(ra)) === ler(path.resolve(rb)));
  for (const id of ids) {
    const [aa, ab] = [pistaDe(BA, id), pistaDe(BB, id)];
    if (!aa.ok) { console.log("PULADA", id); continue; }
    const [x, y] = [montar(path.resolve(ra), BA, FA, aa)(), montar(path.resolve(rb), BB, FB, ab)()];
    const [sx, sy] = [JSON.stringify(canon(x)), JSON.stringify(canon(y))];
    total++; if (sx !== sy) falhas++;
    console.log(sx === sy ? "IGUAL    " : "DIFERENTE", id.padEnd(22), "setas", x.length, y.length, hash(canon(x)));
  }
}
console.log(falhas ? `FALHOU: ${falhas}/${total}` : `OK: ${total}/${total} pistas idênticas`);
process.exit(falhas ? 1 : 0);
