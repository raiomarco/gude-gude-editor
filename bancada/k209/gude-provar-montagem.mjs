import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const baseDir = path.resolve(process.argv[2]);
const candDir = path.resolve(process.argv[3]);
const saida = process.argv[4] || "";
const semente0 = Number(process.argv[5] || 2409);
const V = await import(pathToFileURL(path.join(baseDir, "blocos.js")).href);
const C = await import(pathToFileURL(path.join(candDir, "blocos.js")).href);
const temas = await import(pathToFileURL(path.join(candDir, "temas.js")).href);
const TEMAS = Object.keys(temas.TEMAS || {}).filter((t) => temas.TEMAS[t] && !temas.TEMAS[t].indisponivel);

const PISTAS = [
  "cima1", "cima2", "cima3", "cima4",
  "tudo-caro", "longa", "diagonal", "roletas", "funis",
  "canhoes-4", "canhoes-8", "canhoes-16", "canhoes-198",
  "freio-e-barreira", "freio-barreira-queda",
  "apocalipse", "botao-e-porta", "bumper-e-caixa", "canhoes-cruzados",
  "portal-e-encontro", "funil-com-pinos", "pecas-v25",
];

function sorteio(s) {
  let x = s >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function defDaPista(B, id) {
  if (B.ehOficial(id)) return JSON.parse(JSON.stringify(B.PISTAS_OFICIAIS[id]));
  const pasta = ["tudo-caro", "longa", "diagonal", "roletas", "funis", "canhoes-4", "canhoes-8", "canhoes-16", "canhoes-198"].includes(id)
    ? "pistas-estresse" : "pistas-teste";
  const arq = path.join(baseDir, "bancada", pasta, `${id}.json`);
  return JSON.parse(fs.readFileSync(arq, "utf8"));
}

function preparar(B, def) {
  const d = JSON.parse(JSON.stringify(def));
  if (B.emSequencia(d.blocos)) d.blocos = B.encadear(d.blocos, 1000);
  for (const b of d.blocos) b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: B.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return d;
}

function diferenca(a, b, cam = "") {
  if (Object.is(a, b)) return null;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return `${cam}: ${String(a)} vs ${String(b)}`;
  if (Array.isArray(a) !== Array.isArray(b)) return `${cam}: array`;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return `${cam}: ${a.length} vs ${b.length}`;
    for (let i = 0; i < a.length; i++) {
      const d = diferenca(a[i], b[i], `${cam}[${i}]`);
      if (d) return d;
    }
    return null;
  }
  if (a instanceof Map || b instanceof Map) return null;
  if (a instanceof Set || b instanceof Set) {
    const aa = [...a], bb = [...b];
    return diferenca(aa, bb, cam);
  }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of ks) {
    if (k === "chaoDosBlocos" || k === "msDosEncontros") continue;
    const d = diferenca(a[k], b[k], cam ? `${cam}.${k}` : k);
    if (d) return d;
  }
  return null;
}

function foto(an) {
  return {
    ok: an.ok,
    erros: an.erros,
    avisos: an.avisos,
    ligacoes: an.ligacoes,
    paredes: an.pista.paredes,
    ladoDasParedes: an.pista.ladoDasParedes,
    blocoDaParede: an.pista.blocoDaParede,
    pisos: an.pista.pisos,
    blocoDoPiso: an.pista.blocoDoPiso,
    caminho: an.pista.caminho,
    caixa: an.pista.caixa,
    freios: an.pista.freios,
    barreiras: an.pista.barreiras,
  };
}

function pecaLivre(blocos, rnd) {
  const livres = blocos.filter((b) => {
    const d = C.BLOCOS[b.tipo];
    return d && d.unico !== "comeco" && !d.final;
  });
  if (!livres.length) return null;
  return livres[Math.floor(rnd() * livres.length)];
}

function aplicar(def, rnd, historico) {
  const op = ["mover", "girar", "apagar", "colar", "desfazer", "refazer", "tema"][Math.floor(rnd() * 7)];
  const atual = JSON.parse(JSON.stringify(def));
  if (op === "desfazer") {
    if (historico.atras.length) {
      historico.frente.push(atual);
      return { def: historico.atras.pop(), op };
    }
  }
  if (op === "refazer") {
    if (historico.frente.length) {
      historico.atras.push(atual);
      return { def: historico.frente.pop(), op };
    }
  }
  historico.atras.push(atual);
  historico.frente.length = 0;
  const d = JSON.parse(JSON.stringify(atual));
  if (op === "tema") {
    d.tema = TEMAS[Math.floor(rnd() * TEMAS.length)] || d.tema;
    return { def: d, op };
  }
  const b = pecaLivre(d.blocos, rnd);
  if (!b) return { def: d, op: "nada" };
  if (op === "mover") {
    b.x += Math.round((rnd() - 0.5) * 80);
    b.y += Math.round((rnd() - 0.5) * 80);
  } else if (op === "girar") {
    if (!C.BLOCOS[b.tipo].semGiro) b.params.giro = C.normalizarGiro((b.params.giro || 0) + (rnd() < 0.5 ? 45 : -45));
  } else if (op === "apagar") {
    if (d.blocos.length > 3) d.blocos = d.blocos.filter((x) => x.id !== b.id);
  } else if (op === "colar") {
    const novo = JSON.parse(JSON.stringify(b));
    novo.id = Math.max(0, ...d.blocos.map((x) => x.id)) + 1;
    novo.x += 50;
    novo.y += 40;
    d.blocos.push(novo);
  }
  return { def: d, op };
}

const rnd = sorteio(semente0);
let edicoes = 0, diferentes = 0, pistasOk = 0;
const falhas = [];

for (const id of PISTAS) {
  let def;
  try { def = preparar(C, defDaPista(C, id)); }
  catch (e) {
    falhas.push({ pista: id, erro: String(e.message || e) });
    diferentes++;
    continue;
  }
  let anterior = null;
  const historico = { atras: [], frente: [] };
  const passos = 40;
  for (let i = 0; i < passos; i++) {
    if (i) {
      const r = aplicar(def, rnd, historico);
      def = r.def;
    }
    if (i === 1 || i === 2) {
      const d = JSON.parse(JSON.stringify(def));
      const b = pecaLivre(d.blocos, rnd);
      if (b) {
        if (i === 1) { b.x += 12; b.y += 8; }
        else { b.x -= 40; }
        def = d;
      }
    }
    const campoC = C.TAMANHO_DO_CAMPO, campoV = V.TAMANHO_DO_CAMPO;
    const cand = C.montarPista(def, { quantas: 1000, campo: campoC, anterior });
    const base = V.montarPista(def, { quantas: 1000, campo: campoV });
    const d = diferenca(foto(base), foto(cand), id);
    edicoes++;
    if (d) {
      diferentes++;
      falhas.push({ pista: id, passo: i, diff: d });
      break;
    }
    anterior = cand;
  }
  if (!falhas.some((f) => f.pista === id && f.diff)) pistasOk++;
}

const linha = {
  semente: semente0,
  pistas: PISTAS.length,
  pistasOk,
  edicoes,
  diferentes,
  falhas: falhas.slice(0, 12),
  load1: Number(fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0]),
};
if (saida) {
  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.appendFileSync(saida, JSON.stringify(linha) + "\n");
}
console.log(JSON.stringify(linha));
if (diferentes) process.exit(1);
