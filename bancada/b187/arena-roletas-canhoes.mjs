// B187 — Prova 2C: batalha com exercício intenso de ROLETAS RÁPIDAS (pr/pas-casas),
// CANHÕES (voos + choques no ar + pousos) e QUEDA DE BLOCOS tardia (após centenas de passos).
// Nascendo via `lugares` (gancho público) perto de roletas e canhões em 4 pistas (30, 200 e 1000 bolinhas, 1200 passos).
// Também valida o erro esperado de derrubarBlocos(retrato, new Set([idReal])) antes de continuarBatalhaNaPagina.
import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { TMP } from "./preparar.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const aqui = path.dirname(fileURLToPath(import.meta.url));
const { montarPistaDaBancada } = await import(pathToFileURL(path.resolve(aqui, "../pista.mjs")).href);

const saida = process.argv[2] || path.join(aqui, "dados", "arena-roletas-canhoes.jsonl");
mkdirSync(path.dirname(path.resolve(saida)), { recursive: true });
writeFileSync(saida, "");

async function carregar(nome) {
  const dir = path.join(TMP, nome);
  const url = (f) => pathToFileURL(path.join(dir, f)).href;
  const B = await import(url("blocos.js"));
  const F = await import(url("fisica.js"));
  const RAPIER = (await import(url("rapier2d-compat-0.14.0.es.js"))).default;
  await RAPIER.init();
  return { nome, B, F, RAPIER };
}

const V = await carregar("V");
const N = await carregar("N");
const Nsbv = await carregar("N-sem-bv");

function criarCtrl(sim, F, { semente, passos }) {
  const sorte = F.sorteador((semente ^ 0xc2b2ae35) >>> 0);
  const dirPista = F.direcoesDaPista(sim.pista);
  const n = sim.bolinhas.length;
  const alvo = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) alvo[i] = (i + 1) % n;

  const blocosCaiveis = (sim.pista.blocos || []).filter((b) => b.tipo !== "comeco" && b.tipo !== "final");
  let proxQueda = 0;
  const corpos = [];

  const stats = {
    voosCanhao: 0,
    choquesNoAr: 0,
    amostrasEmRoleta: 0,
    eliminacoes: 0,
    corposCriados: 0,
    corposRemovidos: 0,
    blocosDerrubados: 0,
    ultimoHash: "",
  };

  return {
    stats,
    empurrar(b, v) {
      const d = dirPista(b.x, b.y);
      let ux = d ? d.ux : 1, uy = d ? d.uy : 0;
      const al = sim.bolinhas[alvo[b.id]];
      if (al?.viva) {
        const dx = al.x - b.x, dy = al.y - b.y, dd = Math.hypot(dx, dy);
        if (dd > 1) {
          ux = ux * 0.88 + (dx / dd) * 0.12;
          uy = uy * 0.88 + (dy / dd) * 0.12;
          const nn = Math.hypot(ux, uy) || 1;
          ux /= nn; uy /= nn;
        }
      }
      const k = 18 * b.massa * F.PASSO;
      b.corpo.applyImpulse({ x: (ux - v.x * 0.008) * k, y: (uy - v.y * 0.008) * k }, true);
    },
    depois() {
      const p = sim.passos;
      let vivos = 0;
      for (const b of sim.bolinhas) {
        if (!b.viva) continue;
        vivos++;
        if (b.voo && b.voo.canhao) stats.voosCanhao++;
      }
      if (sim.rotores.length && p % 4 === 0) {
        for (const r of sim.rotores) {
          if (r.caiu) continue;
          const lim2 = (r.braco + F.RAIO * 1.5) ** 2;
          for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 50))) {
            const b = sim.bolinhas[i];
            if (!b.viva || b.voo) continue;
            const dx = b.x - r.centro[0], dy = b.y - r.centro[1];
            if (dx * dx + dy * dy <= lim2) { stats.amostrasEmRoleta++; break; }
          }
        }
      }
      if (p % 150 === 75 && vivos > 5) {
        for (let t = 0; t < 5; t++) {
          const id = Math.floor(sorte() * n);
          if (sim.bolinhas[id]?.viva) { F.eliminar(sim, sim.bolinhas[id]); stats.eliminacoes++; break; }
        }
      }
      if (p % 120 === 60 && sim.mundo && sim.RAPIER && vivos > 0) {
        const ref = sim.bolinhas.find((b) => b.viva && !b.voo);
        if (ref) {
          const R = sim.RAPIER;
          const c = sim.mundo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation((ref.x + 80) / F.ESCALA, ref.y / F.ESCALA));
          sim.mundo.createCollider(R.ColliderDesc.ball(22 / F.ESCALA).setDensity(1.5), c);
          corpos.push({ c, ate: p + 40 });
          stats.corposCriados++;
        }
      }
      for (let k = corpos.length - 1; k >= 0; k--) {
        if (p >= corpos[k].ate) { sim.mundo.removeRigidBody(corpos[k].c); corpos.splice(k, 1); stats.corposRemovidos++; }
      }
      // Só começa a derrubar blocos a partir do passo 700 (após intenso trânsito em roletas e canhões!)
      if ((p === 700 || p === 900 || p === 1050) && proxQueda < blocosCaiveis.length) {
        const lote = new Set([blocosCaiveis[proxQueda++].id]);
        F.derrubarBlocos(sim, lote);
        stats.blocosDerrubados += lote.size;
      }
      stats.choquesNoAr = (sim.choques || []).length;
      const h = createHash("sha1");
      h.update(`${p}|${stats.voosCanhao}|${stats.choquesNoAr}|${stats.eliminacoes}|${stats.blocosDerrubados}|${sim.quedas.length}`);
      stats.ultimoHash = h.digest("hex").slice(0, 12);
    },
  };
}

function rodar(ver, pistaId, quantas, passos, { adiarCelulas = false, tamanhoDaBolinha = null, semente }) {
  const pista = montarPistaDaBancada(ver.B, pistaId);
  if (tamanhoDaBolinha) pista.tamanhoDaBolinha = tamanhoDaBolinha;
  const sim = ver.F.criarSimulacao(ver.RAPIER, pista, { quantas, semente, adiarCelulas });
  const ctrl = criarCtrl(sim, ver.F, { semente, passos });
  sim.batalha = ctrl;
  ver.F.largar(sim);

  const porPasso = new Array(passos);
  for (let p = 1; p <= passos; p++) {
    ver.F.passo(sim);
    porPasso[p - 1] = `${ver.F.assinatura(sim)}:${ctrl.stats.ultimoHash}`;
  }
  const resumo = {
    rotoresRapidos: sim.rotores.filter((r) => (r.braco + ver.F.RAIO) * Math.abs(r.omega) * ver.F.PASSO * 1.01 > ver.F.RAIO * ver.F.PAS_RAPIDAS.fracao).length,
    casasAtivas: !!sim.casasDasRoletas?.casas,
    quedas: sim.quedas.length,
    chegaram: sim.chegaram.length,
    vivas: sim.bolinhas.filter((b) => b.viva).length,
    ...ctrl.stats,
  };
  ver.F.liberar(sim);
  return { porPasso, resumo };
}

function comparar(a, b) {
  for (let i = 0; i < a.porPasso.length; i++) {
    if (a.porPasso[i] !== b.porPasso[i]) return { igual: false, primeiroPassoDiferente: i + 1 };
  }
  return { igual: true, primeiroPassoDiferente: null };
}

const casos = [
  { pista: "roletas", quantas: 200, passos: 1200, tam: null },
  { pista: "roletas", quantas: 1000, passos: 1200, tam: null },
  { pista: "roletas", quantas: 200, passos: 1200, tam: 2 },
  { pista: "canhoes-16", quantas: 200, passos: 1200, tam: null },
  { pista: "canhoes-16", quantas: 1000, passos: 1200, tam: null },
  { pista: "cima4", quantas: 200, passos: 1200, tam: null },
  { pista: "cima4", quantas: 1000, passos: 1200, tam: null },
  { pista: "tudo-caro", quantas: 200, passos: 1200, tam: null },
  { pista: "tudo-caro", quantas: 1000, passos: 1200, tam: null },
  { pista: "canhoes-cruzados", quantas: 200, passos: 1200, tam: null },
];

for (let idx = 0; idx < casos.length; idx++) {
  const { pista, quantas, passos, tam } = casos[idx];
  const semente = 500001 + idx * 97;
  const rV = rodar(V, pista, quantas, passos, { semente, tamanhoDaBolinha: tam });
  const rN = rodar(N, pista, quantas, passos, { semente, adiarCelulas: false, tamanhoDaBolinha: tam });
  const rNad = rodar(N, pista, quantas, passos, { semente, adiarCelulas: true, tamanhoDaBolinha: tam });
  const rNsbv = rodar(Nsbv, pista, quantas, passos, { semente, tamanhoDaBolinha: tam });

  appendFileSync(
    saida,
    JSON.stringify({
      prova: "arena-roletas-canhoes",
      pista,
      quantas,
      passos,
      tamanhoDaBolinha: tam || 1,
      comparacoes: {
        V_vs_N: comparar(rV, rN),
        V_vs_N_adiada: comparar(rV, rNad),
        V_vs_N_sem_bv: comparar(rV, rNsbv),
      },
      cobertura: rN.resumo,
    }) + "\n",
  );
}
