// Z206 — Auditoria dos dados brutos da prova W202 (WebKit ?worker=1):
// Lista as 15 cenas que divergiram em RGBA (de 167 com ?worker=1) e cruza
// com as 11 cenas dos diagnósticos W202 (webkit-diag-pausa + webkit-barreira-perto).
// Uso: node bancada/z206/gude-auditar-w202.mjs [bancada/w202/dados] [bancada/z206/dados/auditoria-w202.json]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dirW202 = process.argv[2] || "bancada/w202/dados";
const saida = process.argv[3] || "bancada/z206/dados/auditoria-w202.json";

const arquivos = readdirSync(dirW202).filter((f) => f.includes("webkit") && f.endsWith(".jsonl")).sort();

const blocosWorker = [];
const cenas15 = [];
const ruidosPura = [];
let totalCenasWorker = 0;

for (const arq of arquivos) {
  const linhas = readFileSync(join(dirW202, arq), "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  const ult = linhas.at(-1);
  if (!ult.worker || !ult.resumo) continue;
  const pista = ult.pista || (ult.prova === "uso" ? "uso(freio-e-barreira)" : "desconhecida");
  totalCenasWorker += ult.resumo.cenas;
  blocosWorker.push({
    arquivo: arq,
    prova: ult.prova,
    pista,
    cenas: ult.resumo.cenas,
    imagemIgual: ult.resumo.imagem,
    estadoIgual: ult.resumo.estado,
    ruidoImagemIgual: ult.resumo.ruidoImagem,
    difImagem: ult.resumo.cenas - ult.resumo.imagem,
  });
  for (const r of ult.ruins || []) {
    if (!r.imagem) {
      cenas15.push({
        ordem: cenas15.length + 1,
        arquivo: arq,
        pista,
        idx: r.idx,
        nome: r.nome,
        estadoIgual: r.estado,
        ruidoImagemIgual: r.ruidoImagem,
        pixels: r.VC?.n ?? 0,
        maiorCanal: r.VC?.maior ?? 0,
        caixa: r.VC?.caixa ?? null,
        pxs: r.VC?.pxs ?? [],
      });
    } else if (!r.ruidoImagem) {
      ruidosPura.push({
        arquivo: arq,
        pista,
        idx: r.idx,
        nome: r.nome,
        pixels: r.VV2?.n ?? 0,
        maiorCanal: r.VV2?.maior ?? 0,
        caixa: r.VV2?.caixa ?? null,
        pxs: r.VV2?.pxs ?? [],
      });
    }
  }
}

const diagPausa = JSON.parse(readFileSync(join(dirW202, "webkit-diag-pausa.json"), "utf8"));
const diagBarreira = JSON.parse(readFileSync(join(dirW202, "webkit-barreira-perto.json"), "utf8"));

const cenasDiagW202 = [];
for (const [pista, d] of Object.entries(diagPausa.pistas)) {
  for (const c of d.cenas) {
    cenasDiagW202.push({
      fonte: "webkit-diag-pausa.json",
      pista,
      nome: c.nome,
      todosWNaPura: c.todosWNaPura,
      V_VT_maxPx: c.V_VT.maxPx,
      V_W_maxPx: c.V_W.maxPx,
      V_W_caixa: c.V_W.exemplos?.[0]?.caixa ?? null,
      V_VT_caixa: c.V_VT.exemplos?.[0]?.caixa ?? null,
    });
  }
}
for (const c of diagBarreira.cenas) {
  cenasDiagW202.push({
    fonte: "webkit-barreira-perto.json",
    pista: "freio-e-barreira",
    nome: c.nome,
    todosWNaPura: c.todosWNaPura,
    V_VT_maxPx: c.V_VT.maxPx,
    V_W_maxPx: c.V_W.maxPx,
    V_W_caixa: c.V_W.exemplos?.[0]?.caixa ?? null,
    V_VT_caixa: c.V_VT.exemplos?.[0]?.caixa ?? null,
  });
}

// Classificação exata de cada uma das 15 cenas frente às 11 do diagnóstico W202:
// - "exata": mesmo fluxo, mesmo nome e mesma assinatura de pixels/caixa no diag W202
// - "aproximada": cena parecida no diag W202 mas com sequência de passos/câmera diferente (não reproduziu os mesmos pixels/caixa)
// - "ausente": não rodou no diag W202
const mapaDiag = new Map(cenasDiagW202.map((d) => [`${d.pista}|${d.nome}`, d]));

for (const c of cenas15) {
  const chave = `${c.pista}|${c.nome}`;
  const d = mapaDiag.get(chave);
  if (d) {
    const mesmaCaixa = JSON.stringify(d.V_W_caixa) === JSON.stringify(c.caixa) && d.V_W_maxPx === c.pixels;
    if (d.fonte === "webkit-diag-pausa.json" && mesmaCaixa) {
      c.statusW202 = "exata";
      c.notaW202 = `${d.fonte}: reproduziu exatamente ${c.pixels} px ${JSON.stringify(c.caixa)}`;
    } else {
      c.statusW202 = "aproximada";
      c.notaW202 = `${d.fonte}: passo/câmera diferente (W202 diag deu V_W=${d.V_W_maxPx}px ${JSON.stringify(d.V_W_caixa)}, V_VT=${d.V_VT_maxPx}px ${JSON.stringify(d.V_VT_caixa)}; bateria teve ${c.pixels}px ${JSON.stringify(c.caixa)})`;
    }
  } else if (c.pista === "freio-e-barreira" && c.nome === "freio pegadas no piche, 3D") {
    const d220 = mapaDiag.get("freio-e-barreira|passo 220, 3D");
    c.statusW202 = "aproximada";
    c.notaW202 = `webkit-diag-pausa.json rodou 'passo 220, 3D' via ateExato(220) sem rodar(45)/momentos; reproduziu mesmo 1 px ${JSON.stringify(d220?.V_W_caixa)}`;
  } else {
    c.statusW202 = "ausente";
    c.notaW202 = "não foi executada nos diagnósticos W202";
  }
}

const chaves15 = new Set(cenas15.map((c) => `${c.pista}|${c.nome}`));
const diagForaDas15 = cenasDiagW202.filter(
  (d) => !chaves15.has(`${d.pista}|${d.nome}`) && !(d.pista === "freio-e-barreira" && d.nome === "passo 220, 3D")
);

const resumo = {
  totalCenasWorker,
  totalDivergentesVC: cenas15.length,
  ruidosPuraForaDas15: ruidosPura.length,
  totalDiagW202: cenasDiagW202.length,
  contaSubtraidaAparente: cenas15.length - cenasDiagW202.length,
  contaReal: {
    diagnosticadasExatasNas15: cenas15.filter((c) => c.statusW202 === "exata").length,
    diagnosticadasAproximadasNas15: cenas15.filter((c) => c.statusW202 === "aproximada").length,
    ausentesNoDiagW202: cenas15.filter((c) => c.statusW202 === "ausente").length,
    faltamNoFluxoExato: cenas15.filter((c) => c.statusW202 !== "exata").length,
    cenasDiagW202ForaDas15: diagForaDas15.length,
  },
  observacao:
    "As 11 cenas dos diagnósticos W202 (9 em webkit-diag-pausa + 2 em webkit-barreira-perto) NÃO são um subconjunto das 15 cenas divergentes: 4 delas nem divergiram na bateria W202 (cima4-corte largada 2D, cima4-corte passo 220 3D, freio-barreira-queda largada 3D e passo 220 3D), apenas 4 bateram com cena exata das 15, e 3 foram aproximações com passos/câmera diferentes (2 delas nem reproduziram os pixels da bateria). Logo, faltavam 11 cenas exatas (não 4) — e por segurança a Z206 reexecuta todas as 15 cenas exatas.",
};

const out = {
  prova: "auditoria-w202",
  origem: "origin/aud/w202 (cbcb5e1a)",
  resumo,
  blocosWorker,
  cenas15,
  ruidosPura,
  cenasDiagW202,
  diagForaDas15,
};

writeFileSync(saida, JSON.stringify(out, null, 2) + "\n");
console.log(JSON.stringify(resumo, null, 2));
console.log("\n=== AS 15 CENAS ===");
for (const c of cenas15) {
  console.log(`${String(c.ordem).padStart(2, " ")}. [${c.statusW202.padEnd(10)}] ${c.pista} | ${c.nome} | ${c.pixels}px Δ${c.maiorCanal} ${JSON.stringify(c.caixa)}`);
}
console.log("\n=== 4 CENAS DO DIAG W202 FORA DAS 15 ===");
for (const d of diagForaDas15) {
  console.log(` - ${d.fonte} | ${d.pista} | ${d.nome}`);
}
