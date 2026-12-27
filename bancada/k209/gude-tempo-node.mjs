import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const aDir = path.resolve(process.argv[2]);
const bDir = path.resolve(process.argv[3]);
const saida = process.argv[4];
const pistas = (process.argv[5] || "tudo-caro,cima4,cima1").split(",");
const A = await import(pathToFileURL(path.join(aDir, "blocos.js")).href);
const B = await import(pathToFileURL(path.join(bDir, "blocos.js")).href);
const baseBancada = path.resolve(process.argv[6] || path.join(aDir, "bancada"));

const load1 = () => Number(fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
const mediana = (xs) => xs.slice().sort((a, b) => a - b)[xs.length >> 1];

function defDaPista(Mod, id) {
  if (Mod.ehOficial(id)) return JSON.parse(JSON.stringify(Mod.PISTAS_OFICIAIS[id]));
  const pasta = ["tudo-caro", "longa", "diagonal", "roletas", "funis"].includes(id) ? "pistas-estresse" : "pistas-teste";
  return JSON.parse(fs.readFileSync(path.join(baseBancada, pasta, `${id}.json`), "utf8"));
}
function preparar(Mod, id) {
  const d = defDaPista(Mod, id);
  if (Mod.emSequencia(d.blocos)) d.blocos = Mod.encadear(d.blocos, 1000);
  for (const b of d.blocos) b.params = { ...Mod.parametrosDoBloco(b.tipo, b.params), giro: Mod.normalizarGiro(Number(b.params && b.params.giro) || 0) };
  return d;
}
function peca(def, k) {
  const livres = def.blocos.filter((b) => {
    const d = A.BLOCOS[b.tipo];
    return d && d.unico !== "comeco" && !d.final && !d.semGiro;
  });
  return livres[Math.floor(((k + 0.5) * livres.length) / 7)];
}
function editar(def, caso, k) {
  const d = JSON.parse(JSON.stringify(def));
  const alvo = peca(d, k);
  const b = d.blocos.find((x) => x.id === alvo.id);
  if (caso === "soltar") { b.x += 37; b.y += 21; }
  else if (caso === "girar") b.params.giro = A.normalizarGiro((b.params.giro || 0) + 45);
  else if (caso === "apagar") d.blocos = d.blocos.filter((x) => x.id !== b.id);
  return d;
}
function montar(Mod, def, anterior) {
  if (globalThis.gc) globalThis.gc();
  const t = performance.now();
  Mod.montarPista(def, { quantas: 1000, campo: Mod.TAMANHO_DO_CAMPO, anterior });
  return performance.now() - t;
}

const carga0 = load1();
fs.mkdirSync(path.dirname(saida), { recursive: true });

for (const id of pistas) {
  const defA = preparar(A, id);
  const defB = preparar(B, id);
  const antA = A.montarPista(defA, { quantas: 1000, campo: A.TAMANHO_DO_CAMPO });
  const antB = B.montarPista(defB, { quantas: 1000, campo: B.TAMANHO_DO_CAMPO });
  montar(A, defA, antA);
  montar(B, defB, antB);
  for (const caso of ["soltar", "girar", "apagar"]) {
    const acc = { A: [], B: [] };
    for (let k = 0; k < 7; k++) {
      const ea = editar(defA, caso, k);
      const eb = editar(defB, caso, k);
      for (const lado of ["A", "B", "B", "A"]) {
        if (lado === "A") acc.A.push(montar(A, ea, antA));
        else acc.B.push(montar(B, eb, antB));
      }
    }
    const mA = mediana(acc.A), mB = mediana(acc.B);
    const linha = {
      pista: id, caso, nA: acc.A.length, nB: acc.B.length,
      A: +mA.toFixed(3), B: +mB.toFixed(3),
      ganho: +(mA > 0 ? (mA - mB) / mA : 0).toFixed(4),
      ruidoA: +(Math.max(...acc.A) - Math.min(...acc.A)).toFixed(3),
      ruidoB: +(Math.max(...acc.B) - Math.min(...acc.B)).toFixed(3),
      load1: load1(), carga0,
    };
    fs.appendFileSync(saida, JSON.stringify(linha) + "\n");
    console.log(JSON.stringify(linha));
  }
}
