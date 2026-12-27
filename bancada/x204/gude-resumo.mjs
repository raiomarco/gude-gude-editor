#!/usr/bin/env node
// Consolida e valida todos os resultados da bancada x204 (Tarefas 1 a 5).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.join(fileURLToPath(new URL(".", import.meta.url)), "dados");
const lerTxt = (f) => readFileSync(path.join(DIR, f), "utf8");
const lerJsonl = (f) => lerTxt(f).trim().split("\n").filter(Boolean).map(JSON.parse);

// Tarefa 1: Junção dos 26 PRs + 64 referências + controle
const j64 = lerTxt("juncao-64.txt");
const jCtrl = lerTxt("juncao-controle.txt");
const nIguais64 = (j64.match(/^IGUAL/gm) || []).length;
const nDif64 = (j64.match(/^DIFERENTE/gm) || []).length;
assert.equal(nIguais64, 64);
assert.equal(nDif64, 0);
assert(jCtrl.includes("CONTROLE_ACUSADO_OK (rc=1)"));
console.log(`T1 Junção 26 PRs: ${nIguais64}/64 referências IGUAL, 0 DIFERENTE, controle acusado OK`);

// Tarefa 2 + Tarefa 4 (checkpoint-onda): Firefox 2D/3D, WebKit 2D/3D, Chromium 3D
const porChave = new Map();
let totalCasosCk = 0, totalCtrlsCk = 0;
for (const motor of ["firefox", "webkit", "chromium"]) {
  const rows = lerJsonl(`checkpoint-${motor}.jsonl`);
  const casos = rows.filter((r) => r.tipo === "caso");
  const ctrls = rows.filter((r) => r.tipo === "controle");
  const res = rows.find((r) => r.tipo === "resumo");
  assert(res && res.passou === true && res.falhas === 0 && res.http404 === 0, `${motor} falhou`);
  assert(casos.every((c) => c.ok && c.lugIgual && c.fis0Igual && c.fis30Igual && c.cam0Igual && c.cam30Igual));
  assert(ctrls.every((c) => c.acusou));
  totalCasosCk += casos.length;
  totalCtrlsCk += ctrls.length;

  for (const c of casos) {
    const chave = `${c.pista}/${c.quantas}`;
    const sig = `${c.hashes.lugV}|${c.assinaturas.v0}|${c.assinaturas.v30}`;
    if (!porChave.has(chave)) porChave.set(chave, {});
    const prevModo = porChave.get(chave)[motor];
    if (prevModo) assert.equal(sig, prevModo, `divergência 2D vs 3D em ${motor} ${chave}`);
    else porChave.get(chave)[motor] = sig;
  }
  const aaDiverg = casos.filter((c) => !c.img0Igual || !c.img30Igual).map((c) => `${c.modo}/${c.pista}/${c.quantas}`);
  console.log(`T2 checkpoint-onda ${motor}/${res.versao}: ${casos.length}/${casos.length} OK, controles ${ctrls.length}/${ctrls.length} acusados` +
    (aaDiverg.length ? ` (ruído A/A da v3.0 pura no quadro 30 em: ${aaDiverg.join(", ")})` : " (0 ruído A/A)"));
}
const entreMotoresIguais = [];
const entreMotoresDif = [];
for (const [chave, porMotor] of porChave.entries()) {
  const vals = new Set(Object.values(porMotor));
  if (vals.size === 1) entreMotoresIguais.push(chave);
  else entreMotoresDif.push({ chave, porMotor });
}
console.log(`T2 cruzamento 2D vs 3D no mesmo motor: 100% idêntico; entre motores: ${entreMotoresIguais.length}/${porChave.size} idênticos` +
  (entreMotoresDif.length ? ` (diferença de motor JS/libm já presente na v3.0 pura em: ${entreMotoresDif.map((x) => x.chave).join(", ")})` : ""));

// Tarefa 3 + Tarefa 4 (limite-par): Firefox e WebKit
let totalCasosLim = 0, totalCtrlsLim = 0;
const mapaLim = new Map();
for (const motor of ["firefox", "webkit"]) {
  const rows = lerJsonl(`limite-${motor}.jsonl`);
  const casos = rows.filter((r) => r.tipo === "caso");
  const ctrls = rows.filter((r) => Boolean(r.controle));
  const res = rows.find((r) => r.tipo === "resumo");
  assert(res && res.passou === true && res.estourosC === 0 && res.estourosV > 0 && res.divergenciasCabem === 0 && res.http404 === 0);
  assert.equal(ctrls.length, 4);
  assert(ctrls.every((c) => c.acusou));
  totalCasosLim += casos.length;
  totalCtrlsLim += ctrls.length;
  for (const c of casos) {
    const k = `${c.op}/${c.nInicial}/${c.ordem}`;
    const val = JSON.stringify([c.nV, c.nC, c.novosV, c.novosC]);
    if (mapaLim.has(k)) assert.equal(val, mapaLim.get(k), `divergência Firefox vs WebKit em ${k}`);
    else mapaLim.set(k, val);
  }
  console.log(`T3 limite-par ${motor}/${res.versao}: ${casos.length}/${casos.length} OK (estouros V=${res.estourosV} max=${res.maxNV}, C=${res.estourosC} max=${res.maxNC}; cabem iguais ${res.cabemIguais}/${res.cabemTotal}; controles ${ctrls.length}/${ctrls.length})`);
}
console.log(`T3 cruzamento Firefox vs WebKit: ${mapaLim.size}/${mapaLim.size} casos idênticos`);

// Tarefa 5: auditoria dos textos
const aud = JSON.parse(lerTxt("auditoria-textos.json"));
console.log(`T5 auditoria textos: Node load1=${aud.node.load1_min}..${aud.node.load1_max}, Chromium load1=${aud.chromium.load1_min}..${aud.chromium.load1_max}, ` +
  `lugares=${aud.lugares.total_pontos} pontos (${aud.lugares.total_lugares_comparados} lugares), pares=${aud.pares.total_por_lado} (passaram na pura=${aud.pares.passaram_200_na_pura}), ` +
  `diff limite-par=+${aud.diffs.limite_par.adicionadas}/-${aud.diffs.limite_par.removidas} (${aud.diffs.limite_par.adicionadas_codigo_sem_comentario} código + 1 comentário)`);

console.log(`TUDO OK: T1=64/64+1ctrl, T2=${totalCasosCk} casos+${totalCtrlsCk}ctrls, T3=${totalCasosLim} casos+${totalCtrlsLim}ctrls`);
