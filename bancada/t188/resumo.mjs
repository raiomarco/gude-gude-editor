// T188: consolida os JSONLs das 60 rodadas + medição de desempenho em resumo.json.
// uso: node bancada/t188/resumo.mjs <pasta-jsonl> <perf.json> <saida.json>
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BASE, CAND, TELAS } from "./comum.mjs";

const [pasta, perfArq, saida] = process.argv.slice(2);
if (!pasta || !saida) throw new Error("uso: node bancada/t188/resumo.mjs <pasta-jsonl> <perf.json> <saida.json>");

const ordemTelas = Object.keys(TELAS);
const ordemGrupos = ["g1", "g2", "g3", "g4", "g5"];
const ordemPistas = ["cima1", "tudo-caro"];

const rodadas = [];
for (const arq of readdirSync(pasta).filter((f) => f.endsWith(".jsonl")).sort()) {
  const linhas = readFileSync(join(pasta, arq), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const final = linhas.find((x) => x.resumo);
  const lados = {};
  for (const x of linhas) if (x.lado) lados[x.lado] = { segundos: x.segundos, dados: x.dados, parou: x.parou, falhas: x.falhas, erros: x.erros, console: x.console };
  if (!final) throw new Error(`sem resumo em ${arq}`);
  rodadas.push({
    arquivo: arq,
    grupo: final.grupo,
    tela: final.tela,
    rotulo: TELAS[final.tela]?.rotulo || final.tela,
    pista: final.pista,
    dpr: final.dpr,
    passou: final.passou,
    resumo: final.resumo,
    controles: final.controles,
    limpo: final.limpo,
    ruins: final.ruins,
    dadosV: lados.V?.dados || null,
    dadosC: lados.C?.dados || null,
  });
}

rodadas.sort((a, b) =>
  ordemTelas.indexOf(a.tela) - ordemTelas.indexOf(b.tela) ||
  ordemGrupos.indexOf(a.grupo) - ordemGrupos.indexOf(b.grupo) ||
  ordemPistas.indexOf(a.pista) - ordemPistas.indexOf(b.pista)
);

const tabela = [];
for (const tela of ordemTelas) {
  for (const grupo of ordemGrupos) {
    const sub = rodadas.filter((r) => r.tela === tela && r.grupo === grupo);
    if (!sub.length) continue;
    const cenas = sub.reduce((s, r) => s + r.resumo.cenas, 0);
    const iguaisImg = sub.reduce((s, r) => s + r.resumo.imagem, 0);
    const iguaisEst = sub.reduce((s, r) => s + r.resumo.estado, 0);
    const ruidoImg = sub.reduce((s, r) => s + r.resumo.ruidoImagem, 0);
    const ruidoEst = sub.reduce((s, r) => s + r.resumo.ruidoEstado, 0);
    const ctrlPixel = sub.every((r) => r.controles.pixel);
    const ctrlGesto = sub.every((r) => r.controles.gesto1px);
    const ctrlMut = sub.every((r) => r.controles.mutante);
    const ok = sub.every((r) => r.passou);
    tabela.push({
      tela,
      rotulo: TELAS[tela].rotulo,
      grupo,
      rodadas: sub.length,
      pistas: sub.map((r) => r.pista),
      cenas,
      iguaisImg,
      iguaisEst,
      ruidoZero: ruidoImg === cenas && ruidoEst === cenas,
      controleAcusado: { pixel: ctrlPixel, gesto1px: ctrlGesto, mutante: ctrlMut, todos: ctrlPixel && ctrlGesto && ctrlMut },
      passou: ok,
    });
  }
}

const totais = {
  rodadas: rodadas.length,
  passaram: rodadas.filter((r) => r.passou).length,
  cenas: rodadas.reduce((s, r) => s + r.resumo.cenas, 0),
  iguaisImg: rodadas.reduce((s, r) => s + r.resumo.imagem, 0),
  iguaisEst: rodadas.reduce((s, r) => s + r.resumo.estado, 0),
  ruidoImg: rodadas.reduce((s, r) => s + r.resumo.ruidoImagem, 0),
  ruidoEst: rodadas.reduce((s, r) => s + r.resumo.ruidoEstado, 0),
  pixel: rodadas.reduce((s, r) => s + r.resumo.pixel, 0),
  gesto1pxAcusado: rodadas.filter((r) => r.controles.gesto1px).length,
  mutanteAcusado: rodadas.filter((r) => r.controles.mutante).length,
};

let perf = null;
if (perfArq) {
  for (const arq of perfArq.split(",").filter((p) => p && existsSync(p))) {
    const d = JSON.parse(readFileSync(arq, "utf8"));
    if (!perf) perf = d;
    else Object.assign(perf.telas, d.telas);
  }
}

const saidaObj = {
  base: BASE,
  candidata: CAND,
  geradoEm: new Date().toISOString(),
  totais,
  tabela,
  perf,
  rodadas,
};

writeFileSync(saida, JSON.stringify(saidaObj, null, 2) + "\n");
console.log("Totais:", JSON.stringify(totais));
for (const t of tabela) {
  console.log(`| ${t.rotulo} | ${t.grupo} | ${t.rodadas} | ${t.iguaisImg}/${t.cenas} img, ${t.iguaisEst}/${t.cenas} est | ${t.controleAcusado.todos ? "px+1px+mut" : JSON.stringify(t.controleAcusado)} | ${t.passou ? "OK" : "FALHA"} |`);
}
