// Comparador direto por Object.is do estado inteiro da física: v3.0 pura contra candidata.
// Inclui pistas do acervo, novas pistas com FREIO e BARREIRA, queda de blocos e checkpoint.
// Uso:
//   node bancada/v300/provar-fisica.mjs <base> <candidata> [--rapido] [--controles]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { analisarPistaDaBancada, definicaoDaPista, SEMENTE } from "../pista.mjs";
import { agendaDaProva, opcoesDaProva } from "../queda/casos.mjs";

const args = process.argv.slice(2);
const rapido = args.includes("--rapido");
const rodarControles = args.includes("--controles");
const pos = args.filter((a) => !a.startsWith("--"));
if (pos.length < 2) {
  console.error("Uso: node bancada/v300/provar-fisica.mjs <base> <candidata> [--rapido] [--controles]");
  process.exit(2);
}
const [baseDir, candDir] = pos.map((p) => path.resolve(p));

const CASOS_COMPLETOS = [
  { pista: "cima1", n: 200, segundos: 30, K: 60 },
  { pista: "cima4", n: 200, segundos: 30, K: 60 },
  { pista: "cima4", n: 500, segundos: 15, K: 60, checkpoint: "final" },
  { pista: "portal-e-encontro", n: 200, segundos: 25, K: 30 },
  { pista: "apocalipse", n: 200, segundos: 8, K: 30 },
  { pista: "bumper-e-caixa", n: 100, segundos: 25, K: 30 },
  { pista: "botao-e-porta", n: 30, segundos: 20, K: 30 },
  { pista: "roletas", n: 200, segundos: 20, K: 60 },
  { pista: "tudo-caro", n: 200, segundos: 20, K: 60 },
  { pista: "freio-e-barreira", n: 200, segundos: 25, K: 30 },
  { pista: "freio-e-barreira", n: 500, segundos: 20, K: 60, checkpoint: "final" },
  { pista: "freio-barreira-queda", n: 200, segundos: 25, K: 30 },
  { pista: "freio-e-barreira", n: 200, queda: true, K: 60 },
];

const CASOS_CONTROLE = [
  { pista: "freio-e-barreira", n: 100, segundos: 15, K: 60 },
  { pista: "freio-e-barreira", n: 100, segundos: 10, K: 60, checkpoint: "final" },
  { pista: "freio-barreira-queda", n: 100, segundos: 15, K: 60 },
];

const tag = (dir, salt) => (f) => import(`${pathToFileURL(path.join(dir, f)).href}?t=${salt}`);
let seq = 0;
async function carregar(dir) {
  const imp = tag(dir, ++seq);
  const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default;
  await RAPIER.init();
  return { RAPIER, B: await imp("blocos.js"), F: await imp("fisica.js") };
}

function cmpVal(a, b, caminho) {
  if (Object.is(a, b)) return null;
  if (Number.isNaN(a) && Number.isNaN(b)) return null;
  return `${caminho}: base=${String(a)} cand=${String(b)}`;
}

function compararCorpo(ca, cb, pref) {
  const va = ca.linvel(), vb = cb.linvel();
  const ta = ca.translation(), tb = cb.translation();
  return (
    cmpVal(va.x, vb.x, `${pref}.vx`) || cmpVal(va.y, vb.y, `${pref}.vy`) ||
    cmpVal(ca.angvel(), cb.angvel(), `${pref}.w`) ||
    cmpVal(ta.x, tb.x, `${pref}.tx`) || cmpVal(ta.y, tb.y, `${pref}.ty`) ||
    cmpVal(ca.rotation(), cb.rotation(), `${pref}.rot`)
  );
}

function compararEstado(sa, sb) {
  let e = cmpVal(sa.passos, sb.passos, "passos") || cmpVal(sa.tempo, sb.tempo, "tempo") ||
    cmpVal(sa.grupoNormal, sb.grupoNormal, "grupoNormal") ||
    cmpVal(sa.bolinhas.length, sb.bolinhas.length, "bolinhas.length") ||
    cmpVal(sa.chegaram.length, sb.chegaram.length, "chegaram.length") ||
    cmpVal(sa.sairam.length, sb.sairam.length, "sairam.length") ||
    cmpVal((sa.quedas || []).length, (sb.quedas || []).length, "quedas.length");
  if (e) return e;
  for (let i = 0; i < sa.bolinhas.length; i++) {
    const a = sa.bolinhas[i], b = sb.bolinhas[i], p = `b[${i}]`;
    e = cmpVal(a.id, b.id, `${p}.id`) || cmpVal(a.viva, b.viva, `${p}.viva`) ||
      cmpVal(a.chegou, b.chegou, `${p}.chegou`) || cmpVal(a.caiu, b.caiu, `${p}.caiu`) ||
      cmpVal(a.tempo, b.tempo, `${p}.tempo`) ||
      cmpVal(a.x, b.x, `${p}.x`) || cmpVal(a.y, b.y, `${p}.y`) || cmpVal(a.g, b.g, `${p}.g`) ||
      cmpVal(a.ax, b.ax, `${p}.ax`) || cmpVal(a.ay, b.ay, `${p}.ay`) || cmpVal(a.ag, b.ag, `${p}.ag`) ||
      cmpVal(a.lenta, b.lenta, `${p}.lenta`) || cmpVal(a.parada, b.parada, `${p}.parada`) ||
      cmpVal(a.barreira, b.barreira, `${p}.barreira`) ||
      cmpVal(a.noFreio ? sa.pista.freios.indexOf(a.noFreio) : -1, b.noFreio ? sb.pista.freios.indexOf(b.noFreio) : -1, `${p}.noFreio`) ||
      cmpVal(Boolean(a.voo), Boolean(b.voo), `${p}.voo`) ||
      cmpVal(Boolean(a.tubo), Boolean(b.tubo), `${p}.tubo`);
    if (e) return e;
    if (a.viva && a.corpo) {
      e = compararCorpo(a.corpo, b.corpo, p);
      if (e) return e;
    }
  }
  for (let i = 0; i < sa.sairam.length; i++) {
    e = cmpVal(sa.sairam[i].id, sb.sairam[i].id, `sairam[${i}].id`) || cmpVal(sa.sairam[i].tempo, sb.sairam[i].tempo, `sairam[${i}].tempo`);
    if (e) return e;
  }
  for (let i = 0; i < sa.chegaram.length; i++) {
    e = cmpVal(sa.chegaram[i].id, sb.chegaram[i].id, `chegaram[${i}].id`) ||
      cmpVal(sa.chegaram[i].tempo, sb.chegaram[i].tempo, `chegaram[${i}].tempo`);
    if (e) return e;
  }
  for (let i = 0; i < (sa.barreiras || []).length; i++) {
    const a = sa.barreiras[i], b = sb.barreiras[i];
    e = cmpVal(!!a.caiu, !!b.caiu, `barreira[${i}].caiu`) ||
      cmpVal(a.colisor.isEnabled(), b.colisor.isEnabled(), `barreira[${i}].enabled`) ||
      cmpVal(a.batidas.length, b.batidas.length, `barreira[${i}].batidas`);
    if (e) return e;
  }
  for (let i = 0; i < (sa.rotores || []).length; i++) {
    e = cmpVal(sa.rotores[i].angulo, sb.rotores[i].angulo, `rotor[${i}].angulo`) ||
      cmpVal(!!sa.rotores[i].caiu, !!sb.rotores[i].caiu, `rotor[${i}].caiu`);
    if (e) return e;
  }
  for (let i = 0; i < (sa.caixas || []).length; i++) {
    e = cmpVal(sa.caixas[i].quebrou, sb.caixas[i].quebrou, `caixa[${i}].quebrou`) ||
      cmpVal(!!sa.caixas[i].caiu, !!sb.caixas[i].caiu, `caixa[${i}].caiu`);
    if (e) return e;
  }
  for (let i = 0; i < (sa.portas || []).length; i++) {
    e = cmpVal(sa.portas[i].deslize, sb.portas[i].deslize, `porta[${i}].deslize`) ||
      cmpVal(!!sa.portas[i].caiu, !!sb.portas[i].caiu, `porta[${i}].caiu`);
    if (e) return e;
  }
  return null;
}

function lugaresFinal(B, F, pista, n) {
  const { entrada } = pista.blocos.find((b) => B.BLOCOS[b.tipo].final);
  const [x, y] = entrada.p;
  return F.lugaresNoCheckpoint(pista, [x - 100 * Math.cos(entrada.t), y - 100 * Math.sin(entrada.t)], n);
}

function rodarCasos(modA, modB, casos, silencioso = false) {
  let falhas = 0;
  for (const c of casos) {
    const label = `${c.pista}/${c.n}${c.queda ? "/queda" : `/${c.segundos}s`}${c.checkpoint ? `@${c.checkpoint}` : ""}`;
    const anA = analisarPistaDaBancada(modA.B, c.pista);
    const anB = analisarPistaDaBancada(modB.B, c.pista);
    const agA = c.queda ? agendaDaProva(anA, modA.B, modA.F) : null;
    const agB = c.queda ? agendaDaProva(anB, modB.B, modB.F) : null;
    const total = agA ? agA.total + 60 : Math.round(c.segundos / modA.F.PASSO);
    const evA = !c.queda ? definicaoDaPista(modA.B, c.pista).bancada : null;
    const lugA = c.checkpoint ? lugaresFinal(modA.B, modA.F, anA.pista, c.n) : null;
    const lugB = c.checkpoint ? lugaresFinal(modB.B, modB.F, anB.pista, c.n) : null;
    let diff = null;
    if (lugA && lugB) {
      diff = cmpVal(lugA.length, lugB.length, "checkpoint.length");
      for (let i = 0; !diff && i < lugA.length; i++) {
        diff = cmpVal(lugA[i][0], lugB[i][0], `checkpoint[${i}][0]`) || cmpVal(lugA[i][1], lugB[i][1], `checkpoint[${i}][1]`);
      }
    }
    const simA = modA.F.criarSimulacao(modA.RAPIER, anA.pista, agA ? opcoesDaProva(c.pista, anA.pista, modA.F, c.n, SEMENTE) : { quantas: c.n, semente: SEMENTE, lugares: lugA });
    const simB = modB.F.criarSimulacao(modB.RAPIER, anB.pista, agB ? opcoesDaProva(c.pista, anB.pista, modB.F, c.n, SEMENTE) : { quantas: c.n, semente: SEMENTE, lugares: lugB });
    modA.F.largar(simA); modB.F.largar(simB);
    let passoDiff = -1;
    if (diff) passoDiff = 0;
    for (let k = 1; !diff && k <= total; k++) {
      const caem = evA?.quedas?.[k];
      if (caem) { modA.F.derrubarBlocos(simA, new Set(caem)); modB.F.derrubarBlocos(simB, new Set(caem)); }
      modA.F.passo(simA); modB.F.passo(simB);
      if (agA) {
        agA.avancar(simA, { derrubarBlocos: (s, ids) => modA.F.derrubarBlocos(s, ids) }, k, true);
        agB.avancar(simB, { derrubarBlocos: (s, ids) => modB.F.derrubarBlocos(s, ids) }, k, true);
      }
      if (k % c.K === 0 || k === total) {
        diff = compararEstado(simA, simB);
        if (diff) passoDiff = k;
      }
    }
    modA.F.liberar(simA); modB.F.liberar(simB);
    if (diff) {
      falhas++;
      if (!silencioso) console.log(`DIFERENTE ${label} (passo ${passoDiff}): ${diff}`);
    } else if (!silencioso) {
      console.log(`IGUAL     ${label} (Object.is em ${Math.ceil(total / c.K)} pontos)`);
    }
  }
  return falhas;
}

const modA = await carregar(baseDir);
const modB = await carregar(candDir);
const lista = rapido ? CASOS_COMPLETOS.filter((c) => ["cima1", "freio-e-barreira", "freio-barreira-queda", "roletas"].includes(c.pista)) : CASOS_COMPLETOS;
const falhas = rodarCasos(modA, modB, lista);

let ctrlFalhas = 0;
if (rodarControles) {
  const mutacoes = [
    { nome: "ctrl-atrito", arq: "fisica.js", de: "atrito: 0.3,", para: "atrito: 0.30001," },
    { nome: "ctrl-freio", arq: "fisica.js", de: "firme: 12 };", para: "firme: 12.01 };" },
    { nome: "ctrl-barreira", arq: "fisica.js", de: "quique: 0.3,", para: "quique: 0.31," },
    { nome: "ctrl-checkpoint", arq: "fisica.js", de: "PASSO_DA_FILA = RAIO * 2.4,", para: "PASSO_DA_FILA = RAIO * 2.401," },
  ];
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), "gude-ctrl-"));
  try {
    for (const m of mutacoes) {
      const dir = path.join(tmpBase, m.nome);
      fs.mkdirSync(dir, { recursive: true });
      for (const f of fs.readdirSync(candDir)) {
        if (!f.endsWith(".js")) continue;
        const src = path.join(candDir, f), dst = path.join(dir, f);
        if (f === m.arq) {
          const txt = fs.readFileSync(src, "utf8");
          if (!txt.includes(m.de)) throw new Error(`Controle ${m.nome} não encontrou alvo em ${f}`);
          fs.writeFileSync(dst, txt.replace(m.de, m.para));
        } else {
          fs.symlinkSync(src, dst);
        }
      }
      const modM = await carregar(dir);
      const acusou = rodarCasos(modA, modM, CASOS_CONTROLE, true) > 0;
      console.log(`CONTROLE  ${m.nome}: ${acusou ? "ACUSOU (OK)" : "NÃO ACUSOU (DEFEITO DA PROVA!)"}`);
      if (!acusou) ctrlFalhas++;
    }
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
}

console.log(falhas === 0 && ctrlFalhas === 0
  ? `OK: ${lista.length}/${lista.length} casos idênticos (Object.is)${rodarControles ? " + 4/4 controles acusaram" : ""}`
  : `FALHOU: casos=${falhas}, controles_falhos=${ctrlFalhas}`);
process.exit(falhas === 0 && ctrlFalhas === 0 ? 0 : 1);
