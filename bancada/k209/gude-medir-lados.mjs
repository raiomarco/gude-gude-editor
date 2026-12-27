import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { definicaoDaPista } from "../../k209-arvores/cronometro/bancada/pista.mjs";

const raiz = path.resolve(import.meta.dirname, "../../k209-arvores/cronometro");
const B = await import(pathToFileURL(path.join(raiz, "blocos.js")).href);
const saida = process.argv[2] || path.join(import.meta.dirname, "dados", "medida-lados.jsonl");
fs.mkdirSync(path.dirname(saida), { recursive: true });

const load1 = () => Number(fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
const mediana = (xs) => {
  const l = xs.slice().sort((a, b) => a - b);
  return l[l.length >> 1];
};
const clonar = (d) => JSON.parse(JSON.stringify(d));

function preparar(id) {
  const def = clonar(definicaoDaPista(B, id));
  if (B.emSequencia(def.blocos)) def.blocos = B.encadear(def.blocos, 1000);
  for (const b of def.blocos) {
    b.params = { ...B.parametrosDoBloco(b.tipo, b.params), giro: B.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  }
  return def;
}

function montar(def, comLados) {
  if (globalThis.gc) globalThis.gc();
  const t = performance.now();
  const a = B.montarPista(def, { quantas: 1000, campo: B.TAMANHO_DO_CAMPO, lados: comLados });
  const total = performance.now() - t;
  return { total, lados: comLados ? globalThis.msLados : 0, ok: a.ok, paredes: a.pista.paredes.length };
}

function alvos(def) {
  const n = def.blocos.length;
  const ids = [];
  for (let k = 0; k < 7; k++) ids.push(Math.floor(((k + 0.5) * n) / 7));
  return [...new Set(ids)];
}

function podeGirar(b) {
  const d = B.BLOCOS[b.tipo];
  return d && !d.semGiro;
}

function podeApagar(b) {
  const d = B.BLOCOS[b.tipo];
  return d && d.unico !== "comeco" && !d.final;
}

function aplicar(def, caso, i) {
  const d = clonar(def);
  const b = d.blocos[i];
  if (!b) return null;
  if (caso === "soltar") {
    b.x += 37;
    b.y += 21;
    return d;
  }
  if (caso === "girar") {
    if (!podeGirar(b)) return null;
    b.params.giro = B.normalizarGiro((b.params.giro || 0) + 45);
    return d;
  }
  if (caso === "apagar") {
    if (!podeApagar(b)) return null;
    d.blocos = d.blocos.filter((x) => x.id !== b.id);
    return d;
  }
  return null;
}

function amostra(defEditada) {
  const a1 = montar(defEditada, true);
  const b1 = montar(defEditada, false);
  const b2 = montar(defEditada, false);
  const a2 = montar(defEditada, true);
  return { a1, b1, b2, a2 };
}

const pistas = (process.argv[3] || "tudo-caro,cima4,cima1,canhoes-198,freio-e-barreira,longa").split(",");
const linhas = [];
const carga0 = load1();

for (const id of pistas) {
  const def = preparar(id);
  montar(def, true);
  montar(def, false);
  const abrir = [];
  for (let k = 0; k < 5; k++) abrir.push(amostra(def));
  const porCaso = { abrir };
  for (const caso of ["soltar", "girar", "apagar"]) {
    const lista = [];
    for (const i of alvos(def)) {
      const editada = aplicar(def, caso, i);
      if (!editada) continue;
      lista.push({ i, idBloco: def.blocos[i].id, tipo: def.blocos[i].tipo, ...amostra(editada) });
    }
    porCaso[caso] = lista;
  }
  for (const [caso, lista] of Object.entries(porCaso)) {
    const amostras = caso === "abrir" ? lista : lista;
    const montA = [];
    const montB = [];
    const lados = [];
    for (const s of amostras) {
      montA.push(s.a1.total, s.a2.total);
      montB.push(s.b1.total, s.b2.total);
      lados.push(s.a1.lados, s.a2.lados);
    }
    const mA = mediana(montA);
    const mB = mediana(montB);
    const mL = mediana(lados);
    const fracLados = mA > 0 ? mL / mA : 0;
    const fracDiff = mA > 0 ? (mA - mB) / mA : 0;
    const linha = {
      pista: id,
      caso,
      n: amostras.length,
      blocos: def.blocos.length,
      montagem: +mA.toFixed(3),
      semLados: +mB.toFixed(3),
      lados: +mL.toFixed(3),
      fracLados: +fracLados.toFixed(4),
      fracDiff: +fracDiff.toFixed(4),
      load1: load1(),
      carga0,
    };
    linhas.push(linha);
    fs.appendFileSync(saida, JSON.stringify(linha) + "\n");
    console.log(JSON.stringify(linha));
  }
}

const piores = linhas.filter((l) => l.caso !== "abrir");
const maxFrac = Math.max(...piores.map((l) => Math.max(l.fracLados, l.fracDiff)));
const minFrac = Math.min(...piores.map((l) => Math.min(l.fracLados, l.fracDiff)));
console.log(JSON.stringify({ resumo: true, maxFrac, minFrac, carga0, carga1: load1(), linhas: linhas.length }));
