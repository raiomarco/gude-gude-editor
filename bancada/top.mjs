import fs from "node:fs";
const [arquivo, modo] = process.argv.slice(2);
const f = arquivo || "prof/" + fs.readdirSync("prof")[0];
const p = JSON.parse(fs.readFileSync(f));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const dt = p.timeDeltas; const counts = new Map();
p.samples.forEach((s, i) => counts.set(s, (counts.get(s) || 0) + (dt[i] || 0)));
let tot = 0; const agg = new Map();
for (const [id, t] of counts) { const n = byId.get(id); const cf = n.callFrame; const k = `${cf.functionName || "(anon)"} ${cf.url.split("/").pop()}:${cf.lineNumber + 1}`; agg.set(k, (agg.get(k) || 0) + t); tot += t; }
const files = new Map(); for (const [id, t] of counts) {
  const { url, functionName } = byId.get(id).callFrame;
  const f = url.split("/").pop() || (functionName.startsWith("(") ? functionName : "(nativo/wasm)");
  files.set(f, (files.get(f) || 0) + t);
}
console.log("POR ARQUIVO"); [...files].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, t]) => console.log((100 * t / tot).toFixed(1).padStart(5), k));
console.log("TOP FUNÇÕES (self)"); [...agg].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, t]) => console.log((100 * t / tot).toFixed(1).padStart(5), k));

// F17 (02/12): separa a criação pelo caminho todo da amostra. Assim as
// chamadas de baixo (até no Wasm) entram na etapa que as chamou.
if (modo === "--criacao") {
  const pais = new Map();
  for (const n of p.nodes) for (const filho of n.children || []) pais.set(filho, n.id);
  function etapa(id) {
    const pilha = [];
    for (let n = id; n !== undefined; n = pais.get(n)) pilha.push(byId.get(n).callFrame);
    const tem = (nome) => pilha.some((f) => f.functionName === nome);
    if (tem("(garbage collector)")) return "Coletor";
    if (tem("montarPista")) {
      if (tem("ladosDasParedes")) return "Montar pista · lados das paredes";
      if (tem("formasSeTocam")) return "Montar pista · cruzamentos";
      if (tem("geometriaDoBloco")) return "Montar pista · geometria da tartaruga/blocos";
      return "Montar pista · transformação, encaixes e o resto";
    }
    if (!tem("criarSimulacao")) return "Importação, Rapier.init, bancada e ociosidade";
    if (tem("montarCelulas")) return "Simulação · grade fina";
    if (tem("montarGradeDasParedes")) return "Simulação · grade das paredes";
    if (tem("montarGrade")) return "Simulação · grades de zonas, pisos e turbos";
    if (tem("pontasDasParedes")) return "Simulação · pontas das paredes";
    if (tem("quadradosDaPeca") || tem("guardarPeca")) return "Simulação · quadrados das peças";
    if (tem("ligarPecasPerto")) return "Simulação · ativar peças próximas";
    if (tem("createCollider")) return tem("criarParede") ? "Simulação · Rapier, colisores de parede" : "Simulação · Rapier, demais colisores";
    if (tem("createRigidBody")) return "Simulação · Rapier, corpos";
    if (tem("prepararPista")) return "Simulação · restante da preparação";
    if (tem("colocarBolinhas")) return "Simulação · restante da colocação das bolinhas";
    return "Simulação · restante do mundo";
  }
  const etapas = new Map();
  for (const [id, t] of counts) {
    const nome = etapa(id);
    etapas.set(nome, (etapas.get(nome) || 0) + t);
  }
  console.log("ETAPAS DA CRIAÇÃO (ms e % do perfil)");
  for (const [nome, t] of [...etapas].sort((a, b) => b[1] - a[1])) {
    console.log((t / 1000).toFixed(1).padStart(8), (100 * t / tot).toFixed(1).padStart(5), nome);
  }
}
