import fs from "node:fs";

const [caminho, fase, formato] = process.argv.slice(2);
const arquivo = caminho ?? `prof/${fs.readdirSync("prof")[0]}`;
const p = JSON.parse(fs.readFileSync(arquivo, "utf8"));
const nos = new Map(p.nodes.map((n) => [n.id, n.callFrame]));
const pais = new Map();
for (const no of p.nodes) for (const filho of no.children ?? []) pais.set(filho, no.id);
const nome = (f) => `${f.functionName || "(anônima)"} ${f.url.split("/").at(-1) || "(nativo)"}:${f.lineNumber + 1}`;
const ePasso = (f) => f.functionName === "passo" && f.url.endsWith("/fisica.js");
const ePipeline = (f) => f.functionName === "step" && f.url.includes("/rapier2d-");

function classificar(f) {
  if (f.url.startsWith("wasm:")) return "WASM do Rapier";
  if (f.url.includes("/rapier2d-") || /^(js-to-wasm|wasm-to-js)/.test(f.functionName)) return "Cola JS do Rapier";
  if (f.url.endsWith("/fisica.js")) return "JS da física";
  if (f.functionName === "(garbage collector)") return "GC";
  return "Outros";
}

const pilhas = p.samples.map((id) => {
  const pilha = [];
  for (let n = id; n; n = pais.get(n)) pilha.push(nos.get(n));
  return pilha;
});
const primeiro = fase === "--passo" ? pilhas.findIndex((p) => p.some(ePasso)) : 0;
const ultimo = fase === "--passo" ? pilhas.findLastIndex((p) => p.some(ePasso)) : pilhas.length - 1;
if (primeiro < 0) throw new Error("Perfil sem chamadas de passo.");

const grupos = new Map(), proprio = new Map(), inclusivo = new Map();
const somar = (mapa, k, dt) => mapa.set(k, (mapa.get(k) ?? 0) + dt);
let total = 0, pipeline = 0;
for (let i = primeiro; i <= ultimo; i++) {
  const pilha = pilhas[i], dt = p.timeDeltas[i] ?? 0;
  // As amostras de GC ficam na raiz, mesmo quando interrompem o passo.
  if (fase === "--passo" && !pilha.some(ePasso) && classificar(pilha[0]) !== "GC") continue;
  total += dt;
  if (pilha.some(ePipeline)) pipeline += dt;
  somar(grupos, classificar(pilha[0]), dt);
  somar(proprio, nome(pilha[0]), dt);
  for (const n of new Set(pilha.map(nome))) somar(inclusivo, n, dt);
}
const percent = (x) => +(100 * x / total).toFixed(2);
const ordenar = (mapa) => [...mapa].sort((a, b) => b[1] - a[1]).map(([n, t]) => [n, percent(t)]);
const resultado = {
  amostra_ms: +(total / 1000).toFixed(1),
  pipeline_inclusivo_pct: percent(pipeline),
  grupos_pct: Object.fromEntries(ordenar(grupos)),
  proprio_pct: ordenar(proprio).slice(0, 25),
  inclusivo_pct: ordenar(inclusivo).slice(0, 25),
  fisica_proprio_pct: ordenar(proprio).filter(([n]) => n.includes(" fisica.js:")).slice(0, 25),
};
if (formato === "--json") console.log(JSON.stringify(resultado));
else {
  console.log("POR GRUPO", resultado.grupos_pct, "PIPELINE INCLUSIVO", resultado.pipeline_inclusivo_pct);
  console.log("TOP FUNÇÕES (tempo próprio)");
  for (const [n, t] of resultado.proprio_pct) console.log(t.toFixed(2).padStart(6), n);
  console.log("TOP FUNÇÕES (tempo inclusivo)");
  for (const [n, t] of resultado.inclusivo_pct) console.log(t.toFixed(2).padStart(6), n);
}
