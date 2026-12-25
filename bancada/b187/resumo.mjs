// B187 — Consolida todos os arquivos JSONL em bancada/b187/dados/ e imprime a tabela final.
// uso: node bancada/b187/resumo.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const dadosDir = path.join(aqui, "dados");

function lerJsonl(arquivo) {
  const p = path.join(dadosDir, arquivo);
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8")
    .trim()
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

const todos = readdirSync(dadosDir).filter((f) => f.endsWith(".jsonl")).sort();
const porProva = new Map();
for (const f of todos) {
  for (const reg of lerJsonl(f)) {
    const k = reg.prova || f;
    if (!porProva.has(k)) porProva.set(k, []);
    porProva.get(k).push({ _arquivo: f, ...reg });
  }
}

const linhas = [];
const log = (s = "") => { linhas.push(s); console.log(s); };

log("# Resumo consolidado B187");
log(`Arquivos JSONL lidos: ${todos.length} (${todos.join(", ")})`);
log("");

// 1. Arena principal (luta na zona inicial)
const princ = porProva.get("arena-principal") || [];
if (princ.length) {
  const igN = princ.filter((r) => r.comparacoes.V_vs_N.igual).length;
  const igNad = princ.filter((r) => r.comparacoes.V_vs_N_adiada.igual).length;
  const igNsbv = princ.filter((r) => r.comparacoes.V_vs_N_sem_bv.igual).length;
  const passosTotais = princ.reduce((s, r) => s + r.passos, 0);
  log(`[arena-principal] ${princ.length} casos (${passosTotais} passos/versão): V=N ${igN}/${princ.length}, V=N-adiada ${igNad}/${princ.length}, V=N-sem-bv ${igNsbv}/${princ.length}`);
  for (const r of princ) {
    if (!r.comparacoes.V_vs_N.igual || !r.comparacoes.V_vs_N_adiada.igual || !r.comparacoes.V_vs_N_sem_bv.igual) {
      log(`  DIVERGÊNCIA: ${r.pista} ${r.quantas} -> ${JSON.stringify(r.comparacoes)}`);
    }
  }
}

// 2. Arena percurso ativo (roletas, canhões, quedas sob as bolinhas, corpos, eliminações)
const perc = porProva.get("arena-percurso") || [];
if (perc.length) {
  const igN = perc.filter((r) => r.comparacoes.V_vs_N.igual).length;
  const igNad = perc.filter((r) => r.comparacoes.V_vs_N_adiada.igual).length;
  const igNsbv = perc.filter((r) => r.comparacoes.V_vs_N_sem_bv.igual).length;
  const passosTotais = perc.reduce((s, r) => s + r.passos, 0);
  const totQuedas = perc.reduce((s, r) => s + (r.cobertura?.quedas || 0), 0);
  const totVoos = perc.reduce((s, r) => s + (r.cobertura?.voosVistos || 0), 0);
  const totRoletas = perc.reduce((s, r) => s + (r.cobertura?.bolinhasPertoDeRoleta || 0), 0);
  const totElim = perc.reduce((s, r) => s + (r.cobertura?.eliminacoesArena || 0), 0);
  const totCorpos = perc.reduce((s, r) => s + (r.cobertura?.corposCriados || 0), 0);
  log(`[arena-percurso] ${perc.length} casos (${passosTotais} passos/versão): V=N ${igN}/${perc.length}, V=N-adiada ${igNad}/${perc.length}, V=N-sem-bv ${igNsbv}/${perc.length}`);
  log(`  cobertura acumulada: quedas=${totQuedas}, voosCanhao/Portal=${totVoos}, amostrasRoleta=${totRoletas}, eliminacoes=${totElim}, corposCriados=${totCorpos}`);
  for (const r of perc) {
    if (!r.comparacoes.V_vs_N.igual || !r.comparacoes.V_vs_N_adiada.igual || !r.comparacoes.V_vs_N_sem_bv.igual) {
      log(`  DIVERGÊNCIA: ${r.pista} ${r.quantas} -> ${JSON.stringify(r.comparacoes)}`);
    }
  }
}

// 3. Arena percurso tamanhoDaBolinha=2
const tam2 = porProva.get("arena-percurso-tam2") || [];
if (tam2.length) {
  const igN = tam2.filter((r) => r.comparacoes.V_vs_N.igual).length;
  const igNad = tam2.filter((r) => r.comparacoes.V_vs_N_adiada.igual).length;
  const igNsbv = tam2.filter((r) => r.comparacoes.V_vs_N_sem_bv.igual).length;
  log(`[arena-percurso-tam2] ${tam2.length} casos: V=N ${igN}/${tam2.length}, V=N-adiada ${igNad}/${tam2.length}, V=N-sem-bv ${igNsbv}/${tam2.length}`);
  for (const r of tam2) {
    if (!r.comparacoes.V_vs_N.igual || !r.comparacoes.V_vs_N_adiada.igual || !r.comparacoes.V_vs_N_sem_bv.igual) {
      log(`  DIVERGÊNCIA: ${r.pista} ${r.quantas} -> ${JSON.stringify(r.comparacoes)}`);
    }
  }
}

// 3b. Arena intensiva de roletas (pr/pas-casas) e canhões
const rc = porProva.get("arena-roletas-canhoes") || [];
if (rc.length) {
  const igN = rc.filter((r) => r.comparacoes.V_vs_N.igual).length;
  const igNad = rc.filter((r) => r.comparacoes.V_vs_N_adiada.igual).length;
  const igNsbv = rc.filter((r) => r.comparacoes.V_vs_N_sem_bv.igual).length;
  const passosTotais = rc.reduce((s, r) => s + r.passos, 0);
  const totVoos = rc.reduce((s, r) => s + (r.cobertura?.voosCanhao || 0), 0);
  const totChoquesAr = rc.reduce((s, r) => s + (r.cobertura?.choquesNoAr || 0), 0);
  const totRoletas = rc.reduce((s, r) => s + (r.cobertura?.amostrasEmRoleta || 0), 0);
  const totQuedas = rc.reduce((s, r) => s + (r.cobertura?.quedas || 0), 0);
  const casasAtivas = rc.filter((r) => r.cobertura?.casasAtivas).length;
  log(`[arena-roletas-canhoes] ${rc.length} casos (${passosTotais} passos/versão): V=N ${igN}/${rc.length}, V=N-adiada ${igNad}/${rc.length}, V=N-sem-bv ${igNsbv}/${rc.length}`);
  log(`  cobertura acumulada: voosCanhao=${totVoos}, choquesNoAr=${totChoquesAr}, amostrasEmRoleta=${totRoletas}, quedas=${totQuedas}, casasAtivas=${casasAtivas}/${rc.length}`);
  for (const r of rc) {
    if (!r.comparacoes.V_vs_N.igual || !r.comparacoes.V_vs_N_adiada.igual || !r.comparacoes.V_vs_N_sem_bv.igual) {
      log(`  DIVERGÊNCIA: ${r.pista} ${r.quantas} tam=${r.tamanhoDaBolinha} -> ${JSON.stringify(r.comparacoes)}`);
    }
  }
}

// 4. Separação pr/batalha-vetor (vetor guardado)
for (const chave of ["arena-vetor-guardado", "arena-percurso-vetor"]) {
  const vet = porProva.get(chave) || [];
  if (!vet.length) continue;
  const igSbv = vet.filter((r) => r.comparacoes.V_vs_N_sem_bv.igual).length;
  const divN = vet.filter((r) => !r.comparacoes.V_vs_N_esperado_divergir.igual).length;
  const mutN = vet.reduce((s, r) => s + r.vetoresMutados.N, 0);
  const mutV = vet.reduce((s, r) => s + r.vetoresMutados.V, 0);
  log(`[${chave}] ${vet.length} casos: V=N-sem-bv ${igSbv}/${vet.length}, V!=N (proposital) ${divN}/${vet.length}, vetoresMutados V=${mutV} vs N=${mutN}`);
}

// 5. Controles plantados na arena
for (const chave of ["arena-controles", "arena-percurso-controles"]) {
  const ctrl = porProva.get(chave) || [];
  if (!ctrl.length) continue;
  const emp = ctrl.filter((r) => !r.controles.empurrao_1pct.igual).length;
  const eli = ctrl.filter((r) => !r.controles.um_eliminado_a_menos.igual).length;
  const cel = ctrl.filter((r) => !r.controles.uma_celula_errada.igual).length;
  log(`[${chave}] ${ctrl.length} casos: empurrao+1% ${emp}/${ctrl.length}, elim-1 ${eli}/${ctrl.length}, celula-errada ${cel}/${ctrl.length}`);
}

// 6. Reuso da pista (pr/preparar-pista)
const reuso = porProva.get("arena-reuso-pista") || [];
if (reuso.length) {
  const c1 = reuso.filter((r) => r.corrida1_igual.igual).length;
  const c2 = reuso.filter((r) => r.corrida2_mesma_pista_apos_queda_igual.igual).length;
  const c3 = reuso.filter((r) => r.corrida3_tamanhoDaBolinha_mutado_igual.igual).length;
  const c4div = reuso.filter((r) => !r.corrida4_largada_mutada_apos_preparo.igual).length;
  log(`[arena-reuso-pista] ${reuso.length} pistas: c1=${c1}/${reuso.length}, c2(apos queda)=${c2}/${reuso.length}, c3(tamBolinha)=${c3}/${reuso.length}, c4(largada mutada divergiu como esperado)=${c4div}/${reuso.length}`);
}

// 7. Grade adiada
const grade = porProva.get("grade-adiada-batalha") || [];
if (grade.length) {
  const grossas = grade.filter((r) => r.gradesGrossasPasso0.grade.igual && r.gradesGrossasPasso0.gradeDosPisos.igual && r.gradesGrossasPasso0.gradeDosTurbos.igual && r.gradesGrossasPasso0.gradeDasParedes.igual).length;
  const pub = grade.filter((r) => r.consultasPasso0.divergenciasPiso === 0 && r.consultasPasso0.divergenciasTurbo === 0 && r.consultasPasso0.divergenciasDir === 0).length;
  const bat60 = grade.filter((r) => r.batalha60PassosIguais).length;
  const confErr = grade.reduce((s, r) => s + r.passo60Batalha.confirmadasDivergentes, 0);
  const quedaOk = grade.filter((r) => r.aposQueda && r.aposQueda.diferentesNoTotal === 0).length;
  const ctrlSob = grade.filter((r) => r.controleUmaCelulaErrada.sobDemanda60.confirmadasDivergentes > 0).length;
  log(`[grade-adiada-batalha] ${grade.length} pistas: grossas0=${grossas}/${grade.length}, consultasPub=${pub}/${grade.length}, batalha60=${bat60}/${grade.length}, errConfirmadas=${confErr}, aposQueda0Dif=${quedaOk}/${grade.length}, ctrlCelulaSobDemanda=${ctrlSob}/${grade.length}`);
}

// 8. Worker em Node
const worker = porProva.get("worker-batalha") || [];
if (worker.length) {
  const normais = worker.filter((r) => !r.caso.startsWith("w6-"));
  const vetW = worker.filter((r) => r.caso.startsWith("w6-"));
  const okN0 = normais.filter((r) => r.comparacoes.V_vs_N_pagina.igual).length;
  const okN1 = normais.filter((r) => r.comparacoes.V_vs_N_worker.igual).length;
  const okSbv = normais.filter((r) => r.comparacoes.V_vs_N_sem_bv_worker.igual).length;
  const vetSbv = vetW.filter((r) => r.comparacoes.V_vs_N_sem_bv_worker.igual).length;
  const vetDivN1 = vetW.filter((r) => !r.comparacoes.V_vs_N_worker.igual).length;
  const transCtrl = worker.filter((r) => /^w[234]-/.test(r.caso));
  const ctrlAc = transCtrl.filter((r) => !r.comparacoes.V_vs_ctrl_transicao.igual).length;
  log(`[worker-batalha] ${worker.length} casos (${normais.length} paridade + ${vetW.length} vetor): V=N0 ${okN0}/${normais.length}, V=N1 ${okN1}/${normais.length}, V=Nsbv ${okSbv}/${normais.length}; vetor V=Nsbv ${vetSbv}/${vetW.length}, V!=N1 ${vetDivN1}/${vetW.length}; ctrl-transicao ${ctrlAc}/${transCtrl.length}`);
}

writeFileSync(path.join(dadosDir, "resumo.txt"), linhas.join("\n") + "\n");
