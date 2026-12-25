// B187 — Prova 2B (batalha em percurso ativo):
// A arena guia o combate AO LONGO DA PISTA (misturando direção da pista + empurrão
// ao alvo + zona que acompanha o pelotão e fecha), garantindo exercício REAL de
// roletas rápidas (pr/pas-casas), canhões (voo + pouso + choque no ar), turbos,
// caixas, portais, funis, quedas de blocos SOB as bolinhas, corpos criados/removidos
// e eliminações no meio da corrida.
// uso: node bancada/b187/arena-percurso.mjs --modo <principal|vetor|controles|tam2> --pistas ... --quantas ... --passos 1200 --saida out.jsonl
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { TMP } from "./preparar.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const aqui = path.dirname(fileURLToPath(import.meta.url));
const { montarPistaDaBancada } = await import(pathToFileURL(path.resolve(aqui, "../pista.mjs")).href);

function parseArgs(argv) {
  const out = {
    pistas: "cima3,cima4,roletas,canhoes-16,tudo-caro,portal-e-encontro,bumper-e-caixa,apocalipse",
    quantas: "30,200,1000",
    passos: 1200,
    modo: "principal", // "principal" | "vetor" | "controles" | "tam2"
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
  const h = createHash("sha1").update(`b187-percurso|${pistaId}|${quantas}`).digest();
  return (h.readUInt32BE(0) % 1_000_000_000) + 200_000;
}

function criarControladorPercurso(sim, F, opcoes = {}) {
  const {
    semente = 77,
    modoVetor = "imediato",
    forcaMult = 1,
    pularUmEliminado = false,
    totalPassos = 1200,
  } = opcoes;

  const sorte = F.sorteador((semente ^ 0x85ebca6b) >>> 0);
  const n = sim.bolinhas.length;
  const vida = new Float64Array(n).fill(100);
  const alvo = new Int32Array(n).fill(-1);
  const vetoresGuardados = modoVetor === "guardado" ? new Array(n).fill(null) : null;
  const dirPista = F.direcoesDaPista(sim.pista);
  const corposTemporarios = [];
  const blocosDerrubadosSet = new Set();
  const passosQueda = new Set([240, 480, 720, 960].filter((p) => p < totalPassos));
  const passosElim = new Set([150, 360, 600, 840, 1080].filter((p) => p < totalPassos));
  let pulouElim = false;

  // Centro dinâmico da zona (acompanha o pelotão e encolhe)
  let centroX = 0, centroY = 0;
  function atualizarCentro() {
    let sx = 0, sy = 0, c = 0;
    for (const b of sim.bolinhas) {
      if (b.viva && !b.voo && !b.tubo) { sx += b.x; sy += b.y; c++; }
    }
    if (c) { centroX = sx / c; centroY = sy / c; }
  }
  atualizarCentro();

  function escolherAlvo(id) {
    if (n <= 1) return -1;
    for (let t = 0; t < 6; t++) {
      const cand = Math.floor(sorte() * n);
      if (cand !== id && sim.bolinhas[cand]?.viva) return cand;
    }
    return -1;
  }
  for (let i = 0; i < n; i++) alvo[i] = escolherAlvo(i);

  // Centro de cada bloco para escolher blocos ONDE HÁ BOLINHAS na hora da queda!
  const blocosInfo = (sim.pista.blocos || [])
    .filter((bl) => bl.tipo !== "final")
    .map((bl) => {
      const c = bl.caixa;
      return { id: bl.id, tipo: bl.tipo, cx: (c.x1 + c.x2) / 2, cy: (c.y1 + c.y2) / 2, c };
    });

  const stats = {
    empurroes: 0,
    depoisChamadas: 0,
    eliminacoesArena: 0,
    blocosDerrubados: 0,
    corposCriados: 0,
    corposRemovidos: 0,
    turbosLidos: 0,
    voosVistos: 0,
    bolinhasPertoDeRoleta: 0,
    caixasQuebradas: 0,
    portadas: 0,
    vetoresMutados: 0,
    ultimoHashEvento: "",
  };

  let vxSoma = 0, vySoma = 0, danosPasso = 0, elimPasso = 0;

  return {
    stats,
    empurrar(b, v) {
      stats.empurroes++;
      const vx = v.x, vy = v.y;
      if (modoVetor === "guardado") {
        vetoresGuardados[b.id] = { ref: v, x0: vx, y0: vy };
      }

      // Mistura 75% direção da pista (para percorrer roletas, canhões, portais, caixas)
      // com 25% perseguição ao alvo / retorno para a zona que fecha
      const d = dirPista(b.x, b.y);
      let ux = d ? d.ux : 1, uy = d ? d.uy : 0;

      const frac = Math.min(1, sim.passos / Math.max(1, totalPassos));
      const raioZona = 1400 - 1050 * frac;
      const dxC = centroX - b.x, dyC = centroY - b.y;
      const distC = Math.hypot(dxC, dyC) || 1;

      let ax = 0, ay = 0;
      if (distC > raioZona) {
        ax = dxC / distC; ay = dyC / distC;
      } else {
        let aId = alvo[b.id];
        if (aId < 0 || !sim.bolinhas[aId]?.viva) aId = alvo[b.id] = escolherAlvo(b.id);
        if (aId >= 0) {
          const al = sim.bolinhas[aId];
          const dx = al.x - b.x, dy = al.y - b.y, dd = Math.hypot(dx, dy);
          if (dd > 1) { ax = dx / dd; ay = dy / dd; }
        }
      }

      let fx = ux * 0.78 + ax * 0.22;
      let fy = uy * 0.78 + ay * 0.22;
      const fn = Math.hypot(fx, fy) || 1;
      fx /= fn; fy /= fn;

      let multTurbo = 1;
      if (sim.gradeDosTurbos && F.turboEmbaixo(sim, b)) {
        multTurbo = 1.4;
        stats.turbosLidos++;
      }

      const k = 15.5 * multTurbo * forcaMult * b.massa * F.PASSO;
      b.corpo.applyImpulse({ x: (fx - vx * 0.01) * k, y: (fy - vy * 0.01) * k }, true);
      vxSoma += vx;
      vySoma += vy;
    },

    depois() {
      stats.depoisChamadas++;
      const passoAtual = sim.passos;

      if (modoVetor === "guardado") {
        for (let i = 0; i < n; i++) {
          const reg = vetoresGuardados[i];
          if (!reg) continue;
          vetoresGuardados[i] = null;
          const b = sim.bolinhas[i];
          if (reg.ref.x !== reg.x0 || reg.ref.y !== reg.y0) stats.vetoresMutados++;
          if (b.viva && b.corpo) {
            const mag = Math.hypot(reg.ref.x, reg.ref.y);
            if (mag > 0.5) {
              const s = 0.08 * b.massa * F.PASSO;
              b.corpo.applyImpulse({ x: -reg.ref.y * s, y: reg.ref.x * s }, true);
            }
          }
        }
      }

      if (passoAtual % 10 === 0) atualizarCentro();
      const frac = Math.min(1, passoAtual / Math.max(1, totalPassos));
      const raioZona = 1400 - 1050 * frac;

      const idsVivos = [];
      for (let i = 0; i < n; i++) {
        const b = sim.bolinhas[i];
        if (!b.viva) continue;
        idsVivos.push(i);
        if (b.voo) stats.voosVistos++;
        if (Math.hypot(b.x - centroX, b.y - centroY) > raioZona) {
          vida[i] -= 0.7;
          danosPasso++;
        }
        if ((passoAtual + i) % 120 === 0) alvo[i] = escolherAlvo(i);
      }

      // Medir presença perto de roletas ativas (confirma exercício real de pr/pas-casas)
      if (sim.rotores.length && passoAtual % 5 === 0) {
        for (const r of sim.rotores) {
          if (r.caiu) continue;
          const lim = r.braco + F.RAIO * 2;
          const lim2 = lim * lim;
          for (let k = 0; k < idsVivos.length; k += Math.max(1, Math.floor(idsVivos.length / 40))) {
            const b = sim.bolinhas[idsVivos[k]];
            const dx = b.x - r.centro[0], dy = b.y - r.centro[1];
            if (dx * dx + dy * dy <= lim2) { stats.bolinhasPertoDeRoleta++; break; }
          }
        }
      }

      // Eliminações controladas (mantém >= 4 vivas para a corrida continuar rica)
      const elim = [];
      for (const i of idsVivos) {
        if (idsVivos.length - elim.length <= 4) break;
        if (vida[i] <= 0) elim.push(i);
      }
      if (passosElim.has(passoAtual) && elim.length === 0 && idsVivos.length > 5) {
        elim.push(idsVivos[Math.floor(sorte() * idsVivos.length)]);
      }
      for (const i of elim) {
        if (pularUmEliminado && !pulouElim) {
          pulouElim = true;
          vida[i] = 30;
          continue;
        }
        const b = sim.bolinhas[i];
        if (b.viva) {
          F.eliminar(sim, b);
          stats.eliminacoesArena++;
          elimPasso++;
        }
      }

      // Criação e remoção de corpos no Rapier durante a corrida
      if (sim.mundo && sim.RAPIER) {
        if (passoAtual % 80 === 40 && idsVivos.length > 0) {
          const ref = sim.bolinhas[idsVivos[passoAtual % idsVivos.length]];
          if (ref?.viva && !ref.voo) {
            const R = sim.RAPIER;
            const corpo = sim.mundo.createRigidBody(
              R.RigidBodyDesc.dynamic()
                .setTranslation((ref.x + 60) / F.ESCALA, (ref.y - 40) / F.ESCALA)
                .setLinearDamping(0.3),
            );
            sim.mundo.createCollider(
              R.ColliderDesc.ball(26 / F.ESCALA).setRestitution(0.5).setFriction(0.1).setDensity(2),
              corpo,
            );
            corposTemporarios.push({ corpo, expiraEm: passoAtual + 50 });
            stats.corposCriados++;
          }
        }
        for (let k = corposTemporarios.length - 1; k >= 0; k--) {
          if (passoAtual >= corposTemporarios[k].expiraEm) {
            sim.mundo.removeRigidBody(corposTemporarios[k].corpo);
            corposTemporarios.splice(k, 1);
            stats.corposRemovidos++;
          }
        }
      }

      // Queda de bloco ONDE HÁ BOLINHAS VIVAS (garante quedas reais de piso + refazerCelulas!)
      if (passosQueda.has(passoAtual) && idsVivos.length > 4) {
        let melhor = null, melhorQtd = 0;
        for (const bl of blocosInfo) {
          if (blocosDerrubadosSet.has(bl.id)) continue;
          let qtd = 0;
          for (const i of idsVivos) {
            const b = sim.bolinhas[i];
            if (b.x >= bl.c.x1 && b.x <= bl.c.x2 && b.y >= bl.c.y1 && b.y <= bl.c.y2) qtd++;
          }
          // Escolhe bloco que tem bolinhas, mas deixa pelo menos 3 fora dele (ou pega o menor que tenha >=1)
          if (qtd >= 1 && (qtd < idsVivos.length - 2 || melhor === null)) {
            if (qtd > melhorQtd) { melhorQtd = qtd; melhor = bl; }
          }
        }
        if (melhor) {
          blocosDerrubadosSet.add(melhor.id);
          F.derrubarBlocos(sim, new Set([melhor.id]));
          stats.blocosDerrubados++;
        }
      }

      stats.caixasQuebradas = sim.caixas.filter((c) => c.quebrou !== null).length;
      stats.portadas = (sim.portadas || []).length;

      const h = createHash("sha1");
      h.update(
        `${passoAtual}|${danosPasso}|${elimPasso}|${stats.blocosDerrubados}|${stats.corposCriados}|${stats.corposRemovidos}|${sim.quedas.length}|${(sim.mortes || []).length}|${stats.caixasQuebradas}|${stats.portadas}|${vxSoma.toFixed(6)}|${vySoma.toFixed(6)}`,
      );
      stats.ultimoHashEvento = h.digest("hex").slice(0, 12);
      danosPasso = 0; elimPasso = 0; vxSoma = 0; vySoma = 0;
    },
  };
}

function rodar(ver, pistaId, quantas, passos, opcoes = {}) {
  const {
    adiarCelulas = false,
    preencherAosPoucos = false,
    modoVetor = "imediato",
    forcaMult = 1,
    pularUmEliminado = false,
    tamanhoDaBolinha = null,
    semente = sementePara(pistaId, quantas),
  } = opcoes;

  const { B, F, RAPIER } = ver;
  const pista = montarPistaDaBancada(B, pistaId);
  if (tamanhoDaBolinha) pista.tamanhoDaBolinha = tamanhoDaBolinha;
  const sim = F.criarSimulacao(RAPIER, pista, { quantas, semente, adiarCelulas });
  const ctrl = criarControladorPercurso(sim, F, {
    semente,
    modoVetor,
    forcaMult,
    pularUmEliminado,
    totalPassos: passos,
  });
  sim.batalha = ctrl;
  F.largar(sim);

  const porPasso = new Array(passos);
  const hashGeral = createHash("sha1");
  const t0 = performance.now();

  for (let p = 1; p <= passos; p++) {
    if (preencherAosPoucos && sim.completarCelulas && p % 25 === 0) {
      let fatias = 0;
      sim.completarCelulas(() => ++fatias >= 2);
    }
    F.passo(sim);
    const linha = `${F.assinatura(sim)}:${ctrl.stats.ultimoHashEvento}`;
    porPasso[p - 1] = linha;
    hashGeral.update(linha + "\n");
  }

  const ms = Math.round(performance.now() - t0);
  const resumo = {
    versao: ver.nome,
    hashFinal: hashGeral.digest("hex").slice(0, 16),
    vivas: sim.bolinhas.filter((b) => b.viva).length,
    chegaram: sim.chegaram.length,
    quedas: sim.quedas.length,
    mortes: (sim.mortes || []).length,
    blocosCaidos: sim.blocosCaidos ? sim.blocosCaidos.size : 0,
    stats: { ...ctrl.stats },
    celulaCtrlUsada: sim._ctrlCelulaUsada || null,
    ms,
  };
  F.liberar(sim);
  return { porPasso, resumo };
}

function comparar(ref, alvo) {
  const n = Math.min(ref.porPasso.length, alvo.porPasso.length);
  for (let i = 0; i < n; i++) {
    if (ref.porPasso[i] !== alvo.porPasso[i]) {
      return { igual: false, primeiroPassoDiferente: i + 1, ref: ref.porPasso[i], alvo: alvo.porPasso[i] };
    }
  }
  return { igual: true, primeiroPassoDiferente: null };
}

if (cfg.saida) {
  mkdirSync(path.dirname(path.resolve(cfg.saida)), { recursive: true });
  writeFileSync(cfg.saida, "");
}
const gravar = (o) => {
  const l = JSON.stringify(o) + "\n";
  if (cfg.saida) appendFileSync(cfg.saida, l);
  else process.stdout.write(l);
};

if (cfg.modo === "principal" || cfg.modo === "tam2") {
  const V = await carregarVersao("V");
  const N = await carregarVersao("N");
  const Nsbv = await carregarVersao("N-sem-bv");
  const tam = cfg.modo === "tam2" ? 2 : null;

  for (const pistaId of pistas) {
    for (const quantas of quantasLista) {
      const semente = sementePara(pistaId, quantas);
      const rV = rodar(V, pistaId, quantas, cfg.passos, { semente, tamanhoDaBolinha: tam });
      const rN = rodar(N, pistaId, quantas, cfg.passos, { semente, adiarCelulas: false, tamanhoDaBolinha: tam });
      const rNad = rodar(N, pistaId, quantas, cfg.passos, { semente, adiarCelulas: true, preencherAosPoucos: true, tamanhoDaBolinha: tam });
      const rNsbv = rodar(Nsbv, pistaId, quantas, cfg.passos, { semente, tamanhoDaBolinha: tam });

      gravar({
        prova: cfg.modo === "tam2" ? "arena-percurso-tam2" : "arena-percurso",
        pista: pistaId,
        quantas,
        passos: cfg.passos,
        tamanhoDaBolinha: tam || 1,
        semente,
        comparacoes: {
          V_vs_N: comparar(rV, rN),
          V_vs_N_adiada: comparar(rV, rNad),
          V_vs_N_sem_bv: comparar(rV, rNsbv),
        },
        cobertura: {
          quedas: rN.resumo.quedas,
          blocosCaidos: rN.resumo.blocosCaidos,
          voosVistos: rN.resumo.stats.voosVistos,
          bolinhasPertoDeRoleta: rN.resumo.stats.bolinhasPertoDeRoleta,
          turbosLidos: rN.resumo.stats.turbosLidos,
          caixasQuebradas: rN.resumo.stats.caixasQuebradas,
          portadas: rN.resumo.stats.portadas,
          eliminacoesArena: rN.resumo.stats.eliminacoesArena,
          corposCriados: rN.resumo.stats.corposCriados,
          corposRemovidos: rN.resumo.stats.corposRemovidos,
          chegaram: rN.resumo.chegaram,
          vivasFim: rN.resumo.vivas,
        },
        ms: { V: rV.resumo.ms, N: rN.resumo.ms, N_adiada: rNad.resumo.ms },
      });
    }
  }
} else if (cfg.modo === "controles") {
  const N = await carregarVersao("N");
  const NCel = await carregarVersao("N-ctrl-celula");

  for (const pistaId of pistas) {
    for (const quantas of quantasLista) {
      const semente = sementePara(pistaId, quantas);
      const ref = rodar(N, pistaId, quantas, cfg.passos, { semente });
      const cEmp = rodar(N, pistaId, quantas, cfg.passos, { semente, forcaMult: 1.01 });
      const cEli = rodar(N, pistaId, quantas, cfg.passos, { semente, pularUmEliminado: true });
      const cCel = rodar(NCel, pistaId, quantas, cfg.passos, { semente });

      gravar({
        prova: "arena-percurso-controles",
        pista: pistaId,
        quantas,
        passos: cfg.passos,
        semente,
        quedasRef: ref.resumo.quedas,
        controles: {
          empurrao_1pct: comparar(ref, cEmp),
          um_eliminado_a_menos: comparar(ref, cEli),
          uma_celula_errada: {
            ...comparar(ref, cCel),
            celulaUsada: cCel.resumo.celulaCtrlUsada,
          },
        },
      });
    }
  }
} else if (cfg.modo === "vetor") {
  const V = await carregarVersao("V");
  const N = await carregarVersao("N");
  const Nsbv = await carregarVersao("N-sem-bv");

  for (const pistaId of pistas) {
    for (const quantas of quantasLista) {
      const semente = sementePara(pistaId, quantas);
      const rV = rodar(V, pistaId, quantas, cfg.passos, { semente, modoVetor: "guardado" });
      const rN = rodar(N, pistaId, quantas, cfg.passos, { semente, modoVetor: "guardado" });
      const rNsbv = rodar(Nsbv, pistaId, quantas, cfg.passos, { semente, modoVetor: "guardado" });

      gravar({
        prova: "arena-percurso-vetor",
        pista: pistaId,
        quantas,
        passos: cfg.passos,
        semente,
        comparacoes: {
          V_vs_N_sem_bv: comparar(rV, rNsbv),
          V_vs_N_esperado_divergir: comparar(rV, rN),
        },
        vetoresMutados: {
          V: rV.resumo.stats.vetoresMutados,
          N_sem_bv: rNsbv.resumo.stats.vetoresMutados,
          N: rN.resumo.stats.vetoresMutados,
        },
      });
    }
  }
}
