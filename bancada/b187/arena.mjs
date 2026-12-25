// B187 — Prova 2 e 5: Arena de teste (battle royale) bit a bit a cada passo.
// Roda uma fatia de casos em um processo isolado e grava JSONL no caminho dado.
// uso: node bancada/b187/arena.mjs --pistas cima3,cima4 --quantas 30,200,1000 --passos 1200 --modo completo --saida out.jsonl
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { criarControladorArena } from "./comum-arena.mjs";
import { TMP } from "./preparar.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const aqui = path.dirname(fileURLToPath(import.meta.url));
const { montarPistaDaBancada } = await import(pathToFileURL(path.resolve(aqui, "../pista.mjs")).href);

function parseArgs(argv) {
  const out = {
    pistas: "cima3,cima4,roletas,canhoes-16,tudo-caro,portal-e-encontro,bumper-e-caixa,apocalipse",
    quantas: "30,200,1000",
    passos: 1200,
    modo: "principal", // "principal" | "vetor" | "controles" | "reuso"
    saida: "",
    tmp: TMP,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--pistas") out.pistas = argv[++i];
    else if (a === "--quantas") out.quantas = argv[++i];
    else if (a === "--passos") out.passos = Number(argv[++i]);
    else if (a === "--modo") out.modo = argv[++i];
    else if (a === "--saida") out.saida = argv[++i];
    else if (a === "--tmp") out.tmp = argv[++i];
  }
  return out;
}

const cfg = parseArgs(process.argv.slice(2));
const pistas = cfg.pistas.split(",").filter(Boolean);
const quantasLista = cfg.quantas.split(",").map(Number).filter(Boolean);

const cacheVersoes = new Map();
async function carregarVersao(nome) {
  if (cacheVersoes.has(nome)) return cacheVersoes.get(nome);
  const dir = path.join(cfg.tmp, nome);
  const url = (f) => pathToFileURL(path.join(dir, f)).href;
  const B = await import(url("blocos.js"));
  const F = await import(url("fisica.js"));
  const RAPIER = (await import(url("rapier2d-compat-0.14.0.es.js"))).default;
  await RAPIER.init();
  const v = { nome, B, F, RAPIER };
  cacheVersoes.set(nome, v);
  return v;
}

function sementePara(pistaId, quantas) {
  const h = createHash("sha1").update(`b187|${pistaId}|${quantas}`).digest();
  return (h.readUInt32BE(0) % 1_000_000_000) + 100_000;
}

function rodarSimulacao(ver, pistaId, quantas, passos, opcoes = {}) {
  const {
    adiarCelulas = false,
    preencherAosPoucos = false,
    modoVetor = "imediato",
    forcaMult = 1,
    pularUmEliminado = false,
    pistaPronta = null,
    semente = sementePara(pistaId, quantas),
  } = opcoes;

  const { B, F, RAPIER } = ver;
  const pista = pistaPronta || montarPistaDaBancada(B, pistaId);
  const sim = F.criarSimulacao(RAPIER, pista, { quantas, semente, adiarCelulas });
  const ctrl = criarControladorArena(sim, F, {
    semente,
    modoVetor,
    forcaMult,
    pularUmEliminado,
    derrubar: true,
    corposExtras: true,
    totalPassos: passos,
  });
  sim.batalha = ctrl;
  F.largar(sim);

  const porPasso = new Array(passos);
  const hashGeral = createHash("sha1");
  const t0 = performance.now();

  for (let p = 1; p <= passos; p++) {
    if (preencherAosPoucos && sim.completarCelulas && p % 20 === 0) {
      let fatias = 0;
      sim.completarCelulas(() => ++fatias >= 2);
    }
    F.passo(sim);
    const sig = F.assinatura(sim);
    const ev = ctrl.stats.ultimoHashEvento;
    const linha = `${sig}:${ev}`;
    porPasso[p - 1] = linha;
    hashGeral.update(linha + "\n");
  }

  const ms = Math.round(performance.now() - t0);
  const resumo = {
    versao: ver.nome,
    hashFinal: hashGeral.digest("hex").slice(0, 16),
    assinaturaFim: porPasso[passos - 1],
    vivas: sim.bolinhas.filter((b) => b.viva).length,
    quedas: sim.quedas.length,
    mortes: (sim.mortes || []).length,
    blocosCaidos: sim.blocosCaidos ? sim.blocosCaidos.size : 0,
    stats: { ...ctrl.stats },
    celulaCtrlUsada: sim._ctrlCelulaUsada || null,
    pendenteFim: !!sim.completarCelulas,
    ms,
  };
  F.liberar(sim);
  return { porPasso, resumo };
}

function compararPassos(ref, alvo) {
  const n = Math.min(ref.porPasso.length, alvo.porPasso.length);
  for (let i = 0; i < n; i++) {
    if (ref.porPasso[i] !== alvo.porPasso[i]) {
      return {
        igual: false,
        primeiroPassoDiferente: i + 1,
        ref: ref.porPasso[i],
        alvo: alvo.porPasso[i],
      };
    }
  }
  return { igual: true, primeiroPassoDiferente: null };
}

function gravar(obj) {
  const linha = JSON.stringify(obj) + "\n";
  if (cfg.saida) appendFileSync(cfg.saida, linha);
  else process.stdout.write(linha);
}

if (cfg.saida) {
  mkdirSync(path.dirname(path.resolve(cfg.saida)), { recursive: true });
  writeFileSync(cfg.saida, "");
}

if (cfg.modo === "principal") {
  const V = await carregarVersao("V");
  const N = await carregarVersao("N");
  const Nsbv = await carregarVersao("N-sem-bv");

  for (const pistaId of pistas) {
    for (const quantas of quantasLista) {
      const semente = sementePara(pistaId, quantas);
      const rV = rodarSimulacao(V, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato" });
      const rN = rodarSimulacao(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato", adiarCelulas: false });
      const rNadiada = rodarSimulacao(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato", adiarCelulas: true, preencherAosPoucos: true });
      const rNsbv = rodarSimulacao(Nsbv, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato", adiarCelulas: false });

      gravar({
        prova: "arena-principal",
        pista: pistaId,
        quantas,
        passos: cfg.passos,
        semente,
        comparacoes: {
          V_vs_N: compararPassos(rV, rN),
          V_vs_N_adiada: compararPassos(rV, rNadiada),
          V_vs_N_sem_bv: compararPassos(rV, rNsbv),
        },
        resumos: {
          V: rV.resumo,
          N: rN.resumo,
          N_adiada: rNadiada.resumo,
          N_sem_bv: rNsbv.resumo,
        },
      });
    }
  }
} else if (cfg.modo === "vetor") {
  // Separa a diferença proposital de pr/batalha-vetor (modo vetor-guardado):
  // V vs N-sem-bv deve ser 100% IGUAL; V vs N deve DIVERGIR propositalmente.
  const V = await carregarVersao("V");
  const N = await carregarVersao("N");
  const Nsbv = await carregarVersao("N-sem-bv");

  for (const pistaId of pistas) {
    for (const quantas of quantasLista) {
      const semente = sementePara(pistaId, quantas);
      const rV = rodarSimulacao(V, pistaId, quantas, cfg.passos, { semente, modoVetor: "guardado" });
      const rN = rodarSimulacao(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "guardado" });
      const rNsbv = rodarSimulacao(Nsbv, pistaId, quantas, cfg.passos, { semente, modoVetor: "guardado" });

      gravar({
        prova: "arena-vetor-guardado",
        pista: pistaId,
        quantas,
        passos: cfg.passos,
        semente,
        comparacoes: {
          V_vs_N_sem_bv: compararPassos(rV, rNsbv),
          V_vs_N_esperado_divergir: compararPassos(rV, rN),
        },
        vetoresMutados: {
          V: rV.resumo.stats.vetoresMutados,
          N_sem_bv: rNsbv.resumo.stats.vetoresMutados,
          N: rN.resumo.stats.vetoresMutados,
        },
        ms: { V: rV.resumo.ms, N: rN.resumo.ms, N_sem_bv: rNsbv.resumo.ms },
      });
    }
  }
} else if (cfg.modo === "controles") {
  // Controles plantados sobre N (d9377623):
  // 1) empurrão 1% mais forte
  // 2) um eliminado a menos
  // 3) uma célula errada (árvore N-ctrl-celula)
  const N = await carregarVersao("N");
  const NCel = await carregarVersao("N-ctrl-celula");

  for (const pistaId of pistas) {
    for (const quantas of quantasLista) {
      const semente = sementePara(pistaId, quantas);
      const ref = rodarSimulacao(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato" });
      const cEmp = rodarSimulacao(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato", forcaMult: 1.01 });
      const cEli = rodarSimulacao(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato", pularUmEliminado: true });
      const cCel = rodarSimulacao(NCel, pistaId, quantas, cfg.passos, { semente, modoVetor: "imediato" });

      gravar({
        prova: "arena-controles",
        pista: pistaId,
        quantas,
        passos: cfg.passos,
        semente,
        controles: {
          empurrao_1pct: compararPassos(ref, cEmp),
          um_eliminado_a_menos: compararPassos(ref, cEli),
          uma_celula_errada: {
            ...compararPassos(ref, cCel),
            celulaUsada: cCel.resumo.celulaCtrlUsada,
          },
        },
      });
    }
  }
} else if (cfg.modo === "reuso") {
  // Prova do comportamento de pr/preparar-pista quando a mesma `pista` roda duas vezes:
  // (a) sem mutar pista entre corridas (deve ser 100% igual à V, inclusive após derrubarBlocos na 1ª!)
  // (b) mutando pista.tamanhoDaBolinha entre corridas (não está no preparo -> deve funcionar)
  // (c) mutando pista.caixas / pista.paredes / pista.largada depois da 1ª corrida (preparo fica velho -> documentar!)
  const V = await carregarVersao("V");
  const N = await carregarVersao("N");

  for (const pistaId of pistas) {
    const pV = montarPistaDaBancada(V.B, pistaId);
    const pN = montarPistaDaBancada(N.B, pistaId);
    const s1 = sementePara(pistaId, 30);
    const s2 = sementePara(pistaId, 200);

    // Corrida 1 (com quedas de blocos!) + Corrida 2 na MESMA instância de pista (sem mutar pista)
    const rV1 = rodarSimulacao(V, pistaId, 30, 600, { semente: s1, pistaPronta: pV });
    const rN1 = rodarSimulacao(N, pistaId, 30, 600, { semente: s1, pistaPronta: pN, adiarCelulas: true });
    const rV2 = rodarSimulacao(V, pistaId, 200, 600, { semente: s2, pistaPronta: pV });
    const rN2 = rodarSimulacao(N, pistaId, 200, 600, { semente: s2, pistaPronta: pN, adiarCelulas: false });

    // Corrida 3: muta pista.tamanhoDaBolinha = 1.5 na mesma pista (lido em colocarBolinhas, não no preparo)
    pV.tamanhoDaBolinha = 1.5;
    pN.tamanhoDaBolinha = 1.5;
    const rV3 = rodarSimulacao(V, pistaId, 30, 300, { semente: s1 + 7, pistaPronta: pV });
    const rN3 = rodarSimulacao(N, pistaId, 30, 300, { semente: s1 + 7, pistaPronta: pN });

    // Corrida 4: muta pista.largada.x (ou pista.caixas se houver) DEPOIS da 1ª simulação
    pV.largada.x = (pV.largada.x || 0) + 40;
    pN.largada.x = (pN.largada.x || 0) + 40;
    const rV4 = rodarSimulacao(V, pistaId, 30, 120, { semente: s1 + 13, pistaPronta: pV });
    const rN4 = rodarSimulacao(N, pistaId, 30, 120, { semente: s1 + 13, pistaPronta: pN });

    gravar({
      prova: "arena-reuso-pista",
      pista: pistaId,
      corrida1_igual: compararPassos(rV1, rN1),
      corrida2_mesma_pista_apos_queda_igual: compararPassos(rV2, rN2),
      corrida3_tamanhoDaBolinha_mutado_igual: compararPassos(rV3, rN3),
      corrida4_largada_mutada_apos_preparo: compararPassos(rV4, rN4),
    });
  }
}
