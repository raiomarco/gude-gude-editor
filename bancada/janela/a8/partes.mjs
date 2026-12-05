import assert from "node:assert/strict";

// Aplicado só às respostas HTTP da tomada perfilada. Continua a usar o
// Canvas real e a ordem real. O relógio mede inclusive espera dentro da API.
const relogio = `
const a7p = globalThis.a7Partes ||= (() => {
  let tempos = {}, contagem = {};
  const pilha = [];
  const agora = performance.now.bind(performance);
  const marcar = (nome, t) => {
    if (nome) tempos[nome] = (tempos[nome] || 0) + t;
  };
  return {
    abrir(nome) {
      const t = agora(), anterior = pilha.at(-1);
      if (anterior) marcar(anterior.nome, t - anterior.t);
      pilha.push({ nome, t });
    },
    trocar(nome) {
      const anterior = pilha.at(-1), t = agora();
      marcar(anterior.nome, t - anterior.t);
      anterior.nome = nome;
      anterior.t = t;
    },
    sair() {
      const t = agora(), anterior = pilha.pop();
      marcar(anterior.nome, t - anterior.t);
      if (pilha.length) pilha.at(-1).t = t;
    },
    contar(nome, n = 1) { contagem[nome] = (contagem[nome] || 0) + n; },
    fechar() {
      if (pilha.length) throw Error("Perfil de partes desequilibrado");
      const dados = { tempos, contagem };
      tempos = {}; contagem = {};
      return dados;
    },
  };
})();
`;

function funcao(fonte, nome, categoria, etapas = [], contadores = []) {
  const ini = fonte.indexOf(`function ${nome}(`);
  const abre = fonte.indexOf(") {", ini) + 3;
  const fim = fonte.indexOf("\n}", abre);
  assert(ini >= 0 && abre >= 3 && fim > abre, `Função ausente: ${nome}`);
  let meio = fonte.slice(abre, fim);
  for (const [trecho, etapa] of etapas) {
    assert(meio.includes("\n  " + trecho), `Etapa ausente: ${nome}/${trecho}`);
    meio = meio.replace("\n  " + trecho, `\n  a7p.trocar(${JSON.stringify(etapa)});\n  ${trecho}`);
  }
  for (const [trecho, contador, n] of contadores) {
    assert(meio.includes("\n  " + trecho), `Contador ausente: ${nome}/${trecho}`);
    meio = meio.replace("\n  " + trecho,
      `\n  a7p.contar(${JSON.stringify(contador)}${n ? ", " + n : ""});\n  ${trecho}`);
  }
  return fonte.slice(0, abre) + `\n  a7p.abrir(${JSON.stringify(categoria)});\n  try {${meio}\n  } finally { a7p.sair(); }` + fonte.slice(fim);
}

const quadro3D = [
  ["// O cenário", "cenario"],
  ["const rec = recorteDaTela", "recorte"],
  ["const [cx, cy] = alto(-v.plataforma)", "cenario"],
  ["const queda = d.queda", "queda"],
  ["const sp = d.sombraDaPlataforma", "sombraPlataforma"],
  ["// Quem caiu:", "efeitos"],
  ["if (d.direto || pula.size)", "ladrilhos"],
  ["if (queda) desenharQuedaDosBlocos", "queda"],
  ["// Quem cai pelo lado da FRENTE", "efeitos"],
  ["// Os turbos", "turbos"],
  ["// PORTAL: o lado de trás", "portais"],
  ["const passo = Math.max", "efeitos"],
  ["for (const b of sim.bolinhas)", "bolinhas"],
  ["const sc = d.sombraDeContato", "efeitos"],
  ["for (const [bs, x, y, esc] of vivas)", "sombraContato"],
  ["const pulso =", "bolinhas"],
  ["if (!pula.has(\"bolinhas\") && sim.chegaram", "efeitos"],
  ["const [qx, qy] = alto(v.poste)", "postesTopos"],
  ["const [lx, ly] = alto(-1)", "canhoes"],
  ["// CHOQUE NO AR: o pulso leve", "efeitos"],
];

const plataforma = [
  ["// (QUEDA DE BLOCOS: o que caiu não entra", "selecaoLadrilho"],
  ["// A lateral da plataforma", "pisoPlataforma"],
  ["const sb = d.sombrasDoPiso", "sombraPiso"],
  ["// A rampa junto das paredes", "pisoPlataforma"],
  ["// As laterais das paredes", "paredes"],
  ["for (let a = 0; a < (pula.has(\"postesLado\")", "postesLaterais"],
  ["if (!pula.has(\"topo\"))", "paredes"],
];

const simples = [
  ["const segundos = agora", "turbos"],
  ["if (camadas) ctx.drawImage(camadas.paredes", "paredes"],
  ["// BUMPER e CAIXA", "efeitos"],
  ["// PORTAL (", "portais"],
  ["const agoraNaFisica", "efeitos"],
  ["// CANHÃO (o mesmo desenho", "canhoes"],
  ["if (p.arco)", "pisoPlataforma"],
  ["const voando = [], pulando", "bolinhas"],
];

export function instrumentar(nome, fonte) {
  if (nome === "desenho.js") {
    const inicioPouso = fonte.includes("\n  for (const c of pista.canhoes || []) {\n")
      ? "for (const c of pista.canhoes || []) {\n" : "for (const c of pista.canhoes || [])";
    const etapas = [...quadro3D, [inicioPouso, "canhoes"]];
    fonte = funcao(fonte, "desenharQuadro", "outros", etapas, [["const sc = d.sombraDeContato", "bolinhasVisiveis", "vivas.length"],
      ["const [qx, qy] = alto(v.poste)", "postesNoRecorte", "rec.postes.length"]]);
    // A última chamada das duas passadas dos rotores segue os topos de poste.
    const ultimoRotor = fonte.lastIndexOf("\n  rotores.forEach");
    if (ultimoRotor >= 0) fonte = fonte.slice(0, ultimoRotor) + '\n  a7p.trocar("efeitos");' + fonte.slice(ultimoRotor);
    fonte = funcao(fonte, "desenharPlataforma", "pisoPlataforma", plataforma);
    fonte = funcao(fonte, "pintarTurboNoChao", "turboGerarFase", [], [["g.save();", "fasesGeradas"]]);
    fonte = funcao(fonte, "ladrilho", "ladrilhos", [], [["const S = 2 ** k", "ladrilhosGerados"]]);
    fonte = fonte.replace("if (!embaixo && filhos < 4) {", '$&\n        a7p.contar("fallback4x");');
    fonte = funcao(fonte, "tirarBlocoDoDesenho", "queda", [["const sp = d.sombraDaPlataforma", "sombraApagar"]]);
    for (const [f, categoria] of [
      ["copiarLadrilho", "ladrilhos"], ["desenharRampa", "rampa"], ["atlasDasBolinhas", "atlas"],
      ["desenharPortais", "portais"], ["desenharRotor", "rotores"],
      ["fotoDoBloco", "fotoQueda"], ["desenharQuedaDosBlocos", "queda"],
      ["desenharPouso", "pouso"], ["desenharBumpers", "bumpers"], ["desenharCaixas", "caixas"],
      ["desenharQuedas", "bolinhasCaindo"], ["desenharCanhao", "canhaoCorpo"],
    ]) fonte = funcao(fonte, f, categoria);
  }
  if (nome === "externo.js") {
    if (fonte.includes("function pistaDoSimples(")) fonte = funcao(fonte, "pistaDoSimples", "caminhos");
    fonte = funcao(fonte, "desenharSimples", "pisoPlataforma", simples, [
      ["if (camadas) { ctx.drawImage(camadas.chao", "simplesCamada", "Number(!!camadas)"],
    ]);
    fonte = funcao(fonte, "desenharQuadroDoTeste", "outros", [["  desenharBandeirasDoTeste(sim, dpr);", "dom"]]);
  }
  if (nome === "editor.js") {
    fonte = funcao(fonte, "caminhosDaPista", "caminhos");
    fonte = funcao(fonte, "desenharChaoDaPista", "pisoPlataforma");
    fonte = funcao(fonte, "desenharParedesDaPista", "paredes", [["g.fillStyle = css(paleta.posteTopo)", "postesTopos"]]);
  }
  return relogio + fonte;
}
