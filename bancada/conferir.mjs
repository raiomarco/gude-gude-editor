// Conferidor de determinismo do GUDE GUDE (mais forte que a assinatura() final).
// A cada K passos, resume TODO o estado que a corrida e o desenho leem: posição,
// ângulo, velocidade linear e angular de cada bolinha, viva/chegou/caiu, voo,
// cano, tempo, e as listas de eventos (quedas, chegadas, saltos, choques, pinos,
// mortes, caixas quebradas, rotores). Uma otimização só passa se TODOS os
// resumos baterem com os do original, nas mesmas pistas e bolinhas.
//
// uso:
//   node bancada/conferir.mjs gravar   <repo> <saida.json>  [pistas] [bolinhas] [segundos] [K]
//   node bancada/conferir.mjs comparar <repo> <ref.json>
// padrão: cima1,cima2,cima3,cima4  200,1000  60 s  K=60 (um resumo por segundo de corrida)
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";

const [modo, repoArg, arq, pistasArg, nsArg, segArg, kArg] = process.argv.slice(2);
if (!["gravar", "comparar"].includes(modo) || !repoArg || !arq) {
  console.error("uso: node conferir.mjs gravar|comparar <repo> <arquivo.json> [pistas] [bolinhas] [segundos] [K]");
  process.exit(2);
}
const repo = path.resolve(repoArg);
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const ref = modo === "comparar" ? JSON.parse(fs.readFileSync(arq, "utf8")) : null;
const pistas = ref ? ref.pistas : (pistasArg || "cima1,cima2,cima3,cima4").split(",");
const ns = ref ? ref.bolinhas : (nsArg || "200,1000").split(",").map(Number);
const segundos = ref ? ref.segundos : Number(segArg || 60);
const K = ref ? ref.K : Number(kArg || 60);
const SEMENTE = 123456789;

const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const blocos = await imp("blocos.js"), F = await imp("fisica.js");

const f64 = new Float64Array(1), u8 = new Uint8Array(f64.buffer);
function hasher() {
  let h = 2166136261 >>> 0;
  return {
    n(v) { f64[0] = v === undefined || v === null ? NaN : +v; for (let i = 0; i < 8; i++) { h ^= u8[i]; h = Math.imul(h, 16777619) >>> 0; } },
    get() { return h.toString(16).padStart(8, "0"); },
  };
}
const tam = (a) => (a ? a.length : 0);
function resumo(sim) {
  const H = hasher();
  for (const b of sim.bolinhas) {
    H.n(b.id); H.n(b.viva ? 1 : 0); H.n(b.chegou ? 1 : 0); H.n(b.caiu ? 1 : 0); H.n(b.tempo);
    H.n(b.x); H.n(b.y); H.n(b.g); H.n(b.ax); H.n(b.ay); H.n(b.ag);
    H.n(b.voo ? b.voo.fim ?? 1 : 0); H.n(b.tubo ? b.tubo.fim ?? 1 : 0); H.n(b.lenta); H.n(b.parada);
    if (b.viva && b.corpo) {
      const v = b.corpo.linvel(); H.n(v.x); H.n(v.y); H.n(b.corpo.angvel());
      const t = b.corpo.translation(); H.n(t.x); H.n(t.y); H.n(b.corpo.rotation());
    }
  }
  H.n(sim.passos); H.n(sim.tempo);
  for (const k of ["quedas", "chegaram", "sairam", "saltos", "choques", "toquesNoPino", "mortes", "pedacos"]) H.n(tam(sim[k]));
  for (const q of sim.quedas || []) { H.n(q.id); H.n(q.passo); H.n(q.x); H.n(q.y); }
  for (const c of sim.caixas || []) H.n(c.quebrou);
  for (const r of sim.rotores || []) H.n(r.angulo);
  return H.get();
}

const saida = { pistas, bolinhas: ns, segundos, K, semente: SEMENTE, casos: {} };
let falhas = 0;
for (const id of pistas) for (const n of ns) {
  const analise = blocos.montarPista(blocos.PISTAS_OFICIAIS[id], { quantas: 1000 });
  const p = analise.pista;
  const sim = F.criarSimulacao(RAPIER, p, { quantas: n, semente: SEMENTE });
  F.largar(sim);
  const total = Math.round(segundos / F.PASSO), hs = [];
  for (let k = 1; k <= total; k++) { F.passo(sim); if (k % K === 0) hs.push(resumo(sim)); }
  const caso = `${id}/${n}`;
  const uso = { canhoes: tam(p.canhoes), funis: tam(p.funis), rotores: tam(p.rotores), bumpers: tam(p.bumpers), caixas: tam(p.caixas), turbos: tam(p.turbos),
    saltos: tam(sim.saltos), choques: tam(sim.choques), toquesNoPino: tam(sim.toquesNoPino), quedas: tam(sim.quedas), chegaram: tam(sim.chegaram) };
  saida.casos[caso] = { assinatura: F.assinatura(sim), resumos: hs, uso };
  if (ref) {
    const r = ref.casos[caso];
    const primeira = r.resumos.findIndex((h, i) => h !== hs[i]);
    const ok = primeira < 0 && r.assinatura === saida.casos[caso].assinatura;
    if (!ok) falhas++;
    console.log(`${ok ? "IGUAL    " : "DIFERENTE"} ${caso.padEnd(10)} assinatura ${saida.casos[caso].assinatura} (ref ${r.assinatura})` +
      (primeira >= 0 ? ` — diverge no passo ${(primeira + 1) * K}` : ""));
  } else console.log(caso, saida.casos[caso].assinatura, JSON.stringify(uso));
  F.liberar(sim);
}
if (ref) { console.log(falhas ? `FALHOU: ${falhas} caso(s) diferente(s)` : "OK: tudo idêntico ao original"); process.exit(falhas ? 1 : 0); }
fs.writeFileSync(arq, JSON.stringify(saida));
console.log("gravado em", arq);
