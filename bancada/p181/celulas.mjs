// Prova célula a célula nas 22 pistas: deUmaVez, v297, confirmada (se houver _confirmar) e emFatias.
// uso: node celulas.mjs <ref> <T> <cand> <pista>[,<pista>...]
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const [ref, T, cand, pistas] = process.argv.slice(2);
const imp = (d, f) => import(pathToFileURL(path.resolve(d, f)).href);
const { montarPistaDaBancada } = await imp(ref, "bancada/pista.mjs");
const { valorDaCelula } = await imp(ref, "bancada/queda/estado.mjs");
const abrir = async (d) => {
  const [F, B, { default: R }] = await Promise.all(["fisica.js", "blocos.js", "rapier2d-compat-0.14.0.es.js"].map((f) => imp(path.join(T, d), f)));
  await R.init();
  return { F, mundo: (nome, adiarCelulas) => F.criarMundo(R, montarPistaDaBancada(B, nome), { adiarCelulas }) };
};
const V = await abrir("V"), Bbase = await abrir("N"), X = await abrir(`G-${cand}`);
let h = 143143;
const sorte = () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const LADO = 15, vetores = (c) => Object.keys(c).filter((k) => ArrayBuffer.isView(c[k]));
let falhas = 0;

for (const nome of pistas.split(",")) {
  const r = { prova: "celulas", cand, pista: nome, celulas: 0, comZona: 0, borda: 0, confirmadas: 0, dif: { v297: 0, deUmaVez: 0, confirmada: 0, emFatias: 0 }, primeira: null };
  const errou = (campo, texto) => { r.dif[campo]++; r.primeira ??= `${campo}: ${texto}`; };
  const comparar = (campo, a, b) => {
    for (const k of vetores(b)) {
      if (a[k]?.length !== b[k].length) errou(campo, `${k}: ${a[k]?.length} em vez de ${b[k].length}`);
      else for (let i = 0; i < b[k].length; i++) if (!Object.is(a[k][i], b[k][i])) errou(campo, `${k}[${i}]: ${a[k][i]} em vez de ${b[k][i]}`);
    }
    if (a.feitas) errou(campo, "feitas continua viva");
  };
  const v = V.mundo(nome), base = Bbase.mundo(nome), inteira = base.celulas, x1 = X.mundo(nome);
  comparar("deUmaVez", x1.celulas, inteira);
  const x2 = X.mundo(nome, true), c = x2.celulas;
  if (c.valores.some((n) => n)) errou("confirmada", "a grade adiada nasceu com valor");
  for (let j = 0; j < c.ny; j++) for (let i = 0; i < c.nx; i++) {
    const k = X.F._indice(c, i, j), certo = k < 0 ? c.vazio : inteira.valores[k], antigo = valorDaCelula(v.celulas, i + c.x1 / LADO, j + c.y1 / LADO);
    if (certo !== antigo) errou("v297", `${i},${j}: ${certo} em vez de ${antigo}`);
    if (k < 0) continue;
    r.celulas++; if (certo > 1) r.comZona++; if (!certo) r.borda++;
    if (!X.F._confirmar) continue;
    X.F._confirmar(x2, c, k, i, j); r.confirmadas++;
    if (!Object.is(c.valores[k], certo) || !c.feitas[k]) errou("confirmada", `${i},${j}: ${c.valores[k]} em vez de ${certo}`);
  }
  const x3 = X.mundo(nome, true), d = x3.celulas; let voltas = 0;
  while (x3.completarCelulas) {
    let falta = 1 + Math.floor(10 ** (sorte() * 2.5)); voltas++;
    x3.completarCelulas(() => --falta <= 0);
    if (d.feitas && X.F._confirmar) {
      for (let n = 0; n < 40; n++) {
        const i = Math.floor(sorte() * d.nx), j = Math.floor(sorte() * d.ny), k = X.F._indice(d, i, j);
        if (k >= 0) X.F._confirmar(x3, d, k, i, j);
      }
    }
  }
  comparar("emFatias", d, inteira);
  V.F.liberar(v); Bbase.F.liberar(base); for (const s of [x1, x2, x3]) X.F.liberar(s);
  r.voltas = voltas;
  r.resultado = Object.values(r.dif).some((n) => n) || !r.celulas || !r.comZona ? "DIFERENTE" : "IGUAL";
  if (r.resultado !== "IGUAL") falhas++;
  console.log(JSON.stringify(r));
}
process.exitCode = falhas ? 1 : 0;
