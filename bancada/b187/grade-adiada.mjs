// B187 — Prova 3 (e controle de 1 célula errada):
// Com a grade adiada: o que uma arena que lê a grade enquanto incompleta vê de diferente da v2.97?
// uso: node bancada/b187/grade-adiada.mjs --saida dados/grade-adiada.jsonl
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { criarControladorArena } from "./comum-arena.mjs";
import { TMP } from "./preparar.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const aqui = path.dirname(fileURLToPath(import.meta.url));
const { montarPistaDaBancada } = await import(pathToFileURL(path.resolve(aqui, "../pista.mjs")).href);

let saida = "";
let tmp = TMP;
let pistasArg = "cima3,cima4,roletas,canhoes-16,tudo-caro,portal-e-encontro,bumper-e-caixa,apocalipse";
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === "--saida") saida = process.argv[++i];
  else if (process.argv[i] === "--tmp") tmp = process.argv[++i];
  else if (process.argv[i] === "--pistas") pistasArg = process.argv[++i];
}
const pistas = pistasArg.split(",").filter(Boolean);

async function carregar(nome) {
  const dir = path.join(tmp, nome);
  const url = (f) => pathToFileURL(path.join(dir, f)).href;
  const B = await import(url("blocos.js"));
  const F = await import(url("fisica.js"));
  const RAPIER = (await import(url("rapier2d-compat-0.14.0.es.js"))).default;
  await RAPIER.init();
  return { nome, B, F, RAPIER };
}

function compararMapaDeListas(mA, mB) {
  if (!mA && !mB) return { igual: true, chavesA: 0, chavesB: 0 };
  if (!mA || !mB) return { igual: false, motivo: "um é null" };
  if (mA.size !== mB.size) return { igual: false, chavesA: mA.size, chavesB: mB.size };
  for (const [k, lA] of mA) {
    const lB = mB.get(k);
    if (!lB || lA.length !== lB.length) return { igual: false, chave: k };
    for (let i = 0; i < lA.length; i++) {
      if (lA[i] !== lB[i]) return { igual: false, chave: k, idx: i };
    }
  }
  return { igual: true, chaves: mA.size };
}

// Compara todas as células da caixa (nx * ny) entre V (zona/piso) e N (blocos/valores/feitas).
function inspecionarCelulas(simV, simN, FN) {
  const cV = simV.celulas, cN = simN.celulas;
  if (!cV && !cN) return { semCelulas: true };
  const totalCaixa = cV.nx * cV.ny;
  let totalComValorNaV = 0;
  let diferentesNoTotal = 0;
  let confirmadas = 0;
  let confirmadasDivergentes = 0;
  let naoConfirmadasQueTeriamValor = 0;
  let primeiraDivergenciaConfirmada = null;

  for (let j = 0; j < cV.ny; j++) {
    for (let i = 0; i < cV.nx; i++) {
      const idxV = j * cV.nx + i;
      const zV = cV.zona[idxV];
      const pV = cV.piso[idxV];
      const esperado = ((zV + 1) << 1) | pV;
      if (esperado !== 0) totalComValorNaV++;

      const kN = FN._indiceDaCelula(cN, i, j);
      const valN = kN < 0 ? cN.vazio : cN.valores[kN];
      if (valN !== esperado) diferentesNoTotal++;

      if (cN.feitas) {
        if (kN >= 0 && cN.feitas[kN]) {
          confirmadas++;
          if (valN !== esperado) {
            confirmadasDivergentes++;
            if (!primeiraDivergenciaConfirmada) {
              primeiraDivergenciaConfirmada = { i, j, kN, esperado, obtido: valN };
            }
          }
        } else if (valN !== esperado) {
          naoConfirmadasQueTeriamValor++;
        }
      } else {
        // Grade considerada cheia (feitas === null): toda célula deve bater com V!
        if (valN !== esperado) {
          confirmadasDivergentes++;
          if (!primeiraDivergenciaConfirmada) {
            primeiraDivergenciaConfirmada = { i, j, kN, esperado, obtido: valN };
          }
        }
      }
    }
  }

  return {
    totalCaixa,
    celulasAlocadasN: cN.valores.length,
    totalComValorNaV,
    diferentesNoTotal,
    confirmadas,
    confirmadasDivergentes,
    naoConfirmadasQueTeriamValor,
    feitasAtiva: !!cN.feitas,
    completarAtivo: !!simN.completarCelulas,
    primeiraDivergenciaConfirmada,
  };
}

function conferirConsultasPublicas(simV, simN, FV, FN, pistaV) {
  const sorte = FV.sorteador(777);
  const c = pistaV.caixa;
  let divergenciasPiso = 0, divergenciasTurbo = 0, divergenciasDir = 0;
  const dirV = FV.direcoesDaPista(simV.pista);
  const dirN = FN.direcoesDaPista(simN.pista);
  const pontos = 1000;

  for (let k = 0; k < pontos; k++) {
    const x = c.x1 - 50 + sorte() * (c.x2 - c.x1 + 100);
    const y = c.y1 - 50 + sorte() * (c.y2 - c.y1 + 100);
    if (FV.emCimaDoPiso(simV, x, y) !== FN.emCimaDoPiso(simN, x, y)) divergenciasPiso++;
    if (simV.gradeDosTurbos && simN.gradeDosTurbos) {
      const tV = FV.turboEmbaixo(simV, { x, y });
      const tN = FN.turboEmbaixo(simN, { x, y });
      if ((tV ? tV.bloco : null) !== (tN ? tN.bloco : null)) divergenciasTurbo++;
    }
    const dV = dirV(x, y), dN = dirN(x, y);
    if (Boolean(dV) !== Boolean(dN) || (dV && dN && (dV.ux !== dN.ux || dV.uy !== dN.uy))) divergenciasDir++;
  }
  return { pontos, divergenciasPiso, divergenciasTurbo, divergenciasDir };
}

const GV = await carregar("G-V");
const GN = await carregar("G-N");
const GCtrl = await carregar("G-N-ctrl-celula");

if (saida) {
  mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
  writeFileSync(saida, "");
}
const gravar = (o) => {
  const l = JSON.stringify(o) + "\n";
  if (saida) appendFileSync(saida, l);
  else process.stdout.write(l);
};

for (const pistaId of pistas) {
  const pV = montarPistaDaBancada(GV.B, pistaId);
  const pN = montarPistaDaBancada(GN.B, pistaId);
  const pCtrl = montarPistaDaBancada(GCtrl.B, pistaId);

  const simV = GV.F.criarSimulacao(GV.RAPIER, pV, { quantas: 200, semente: 12345 });
  const simN = GN.F.criarSimulacao(GN.RAPIER, pN, { quantas: 200, semente: 12345, adiarCelulas: true });
  const simN2 = GN.F.criarSimulacao(GN.RAPIER, pN, { quantas: 30, semente: 99, adiarCelulas: true });
  const simCtrl = GCtrl.F.criarSimulacao(GCtrl.RAPIER, pCtrl, { quantas: 200, semente: 12345, adiarCelulas: true });

  // 1. Forma de sim.celulas e compartilhamento das grades grossas
  const forma = {
    chavesCelulasV: Object.keys(simV.celulas).sort(),
    chavesCelulasN: Object.keys(simN.celulas).sort(),
    temZonaNaN: "zona" in simN.celulas,
    temPisoNaN: "piso" in simN.celulas,
    gradeCompartilhadaAntesQuedaN: simN.grade === simN2.grade,
    gradeDosPisosCompartilhadaAntesQuedaN: simN.gradeDosPisos === simN2.gradeDosPisos,
    celulasCompartilhadasAntesQuedaN: simN.celulas === simN2.celulas,
  };
  GN.F.liberar(simN2);

  // 2. Grades grossas idênticas no passo 0 (mesmo com adiarCelulas: true)
  const gradesGrossasPasso0 = {
    grade: compararMapaDeListas(simV.grade, simN.grade),
    gradeDosPisos: compararMapaDeListas(simV.gradeDosPisos, simN.gradeDosPisos),
    gradeDosTurbos: compararMapaDeListas(simV.gradeDosTurbos, simN.gradeDosTurbos),
    gradeDasParedes: compararMapaDeListas(simV.gradeDasParedes, simN.gradeDasParedes),
  };

  // 3. Estado da grade fina no passo 0 (completamente vazia em valores)
  const passo0 = inspecionarCelulas(simV, simN, GN.F);
  const consultasPasso0 = conferirConsultasPublicas(simV, simN, GV.F, GN.F, pV);

  // 4. Rodar 60 passos em MODO BATALHA (sem chamar completarCelulas -> só confirmação sob demanda!)
  simV.batalha = criarControladorArena(simV, GV.F, { semente: 12345, derrubar: false, totalPassos: 200 });
  simN.batalha = criarControladorArena(simN, GN.F, { semente: 12345, derrubar: false, totalPassos: 200 });
  simCtrl.batalha = criarControladorArena(simCtrl, GCtrl.F, { semente: 12345, derrubar: false, totalPassos: 200 });
  GV.F.largar(simV);
  GN.F.largar(simN);
  GCtrl.F.largar(simCtrl);

  let sigsIguaisBatalha = true, primeiroPassoDif = null;
  for (let p = 1; p <= 60; p++) {
    GV.F.passo(simV);
    GN.F.passo(simN);
    GCtrl.F.passo(simCtrl);
    if (sigsIguaisBatalha && GV.F.assinatura(simV) !== GN.F.assinatura(simN)) {
      sigsIguaisBatalha = false;
      primeiroPassoDif = p;
    }
  }
  const passo60Batalha = inspecionarCelulas(simV, simN, GN.F);
  const passo60CtrlSobDemanda = inspecionarCelulas(simV, simCtrl, GCtrl.F);

  // Comparação auxiliar: quantas células confirmam em 60 passos no MODO CORRIDA (mesma pista nova)?
  const pNCorr = montarPistaDaBancada(GN.B, pistaId);
  const simNCorr = GN.F.criarSimulacao(GN.RAPIER, pNCorr, { quantas: 200, semente: 12345, adiarCelulas: true });
  GN.F.largar(simNCorr);
  for (let p = 1; p <= 60; p++) GN.F.passo(simNCorr);
  let confirmadasCorrida = 0;
  if (simNCorr.celulas.feitas) {
    for (let k = 0; k < simNCorr.celulas.feitas.length; k++) if (simNCorr.celulas.feitas[k]) confirmadasCorrida++;
  }
  GN.F.liberar(simNCorr);

  // 5. Preenchimento parcial (10 fatias de completarCelulas)
  let fatiasRodadas = 0;
  if (simN.completarCelulas) simN.completarCelulas(() => ++fatiasRodadas >= 10);
  const aposParcial = inspecionarCelulas(simV, simN, GN.F);

  // 6. Derrubar bloco enquanto ainda incompleta -> verifica que completarCelulas termina na hora
  const pendenteAntesQueda = !!simN.completarCelulas;
  const blocoAlvo = (pV.blocos || []).find((bl) => bl.tipo !== "comeco" && bl.tipo !== "final");
  let aposQueda = null, gradesGrossasAposQueda = null;
  if (blocoAlvo) {
    const ids = new Set([blocoAlvo.id]);
    GV.F.derrubarBlocos(simV, ids);
    GN.F.derrubarBlocos(simN, ids);
    GCtrl.F.derrubarBlocos(simCtrl, ids);
    // Termina refazerCelulas em todas
    for (let k = 0; k < 200 && (simV.celulasPorRefazer || simN.celulasPorRefazer || simCtrl.celulasPorRefazer); k++) {
      GV.F.passo(simV);
      GN.F.passo(simN);
      GCtrl.F.passo(simCtrl);
    }
    aposQueda = inspecionarCelulas(simV, simN, GN.F);
    gradesGrossasAposQueda = {
      grade: compararMapaDeListas(simV.grade, simN.grade),
      gradeDosPisos: compararMapaDeListas(simV.gradeDosPisos, simN.gradeDosPisos),
      gradeDosTurbos: compararMapaDeListas(simV.gradeDosTurbos, simN.gradeDosTurbos),
      gradeDasParedes: compararMapaDeListas(simV.gradeDasParedes, simN.gradeDasParedes),
    };
  }
  const aposQuedaCtrl = inspecionarCelulas(simV, simCtrl, GCtrl.F);

  GV.F.liberar(simV);
  GN.F.liberar(simN);
  GCtrl.F.liberar(simCtrl);

  gravar({
    prova: "grade-adiada-batalha",
    pista: pistaId,
    forma,
    gradesGrossasPasso0,
    passo0,
    consultasPasso0,
    batalha60PassosIguais: sigsIguaisBatalha,
    primeiroPassoDif,
    passo60Batalha,
    confirmadas60PassosCorrida: confirmadasCorrida,
    aposParcial10Fatias: aposParcial,
    pendenteAntesQueda,
    aposQueda,
    gradesGrossasAposQueda,
    controleUmaCelulaErrada: {
      sobDemanda60: {
        confirmadasDivergentes: passo60CtrlSobDemanda.confirmadasDivergentes,
        primeira: passo60CtrlSobDemanda.primeiraDivergenciaConfirmada,
      },
      gradeCheiaAposQueda: {
        diferentesNoTotal: aposQuedaCtrl.diferentesNoTotal,
        confirmadasDivergentes: aposQuedaCtrl.confirmadasDivergentes,
        primeira: aposQuedaCtrl.primeiraDivergenciaConfirmada,
      },
    },
  });
}
