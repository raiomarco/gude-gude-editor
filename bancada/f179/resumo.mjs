// F179: resume os arquivos de dados-medida/*.jsonl em contagens e medianas.
// uso: node bancada/f179/resumo.mjs
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("dados-medida/", import.meta.url));
const ler = (f) => {
  const p = dir + f;
  if (!existsSync(p)) return [];
  return readFileSync(p, "utf8").trim().split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
};

const mediana = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : null;
};

const provaC = ler("prova-c.jsonl");
if (provaC.length) {
  const seqs = provaC.reduce((t, x) => t + x.sequencias, 0);
  const diffs = provaC.reduce((t, x) => t + x.diferentes, 0);
  const mais = provaC.filter((x) => x.montouMais).length;
  const reps = provaC.reduce((t, x) => t + (x.cobertura?.repeticoesBarra || 0), 0);
  const linhas = provaC.reduce((t, x) => t + x.linhas, 0);
  const mV = provaC.reduce((t, x) => t + x.montagens.V.completas, 0);
  const mC = provaC.reduce((t, x) => t + x.montagens.C.completas, 0);
  const tipos = new Set();
  const teclas = {};
  for (const x of provaC) {
    for (const t of Object.keys(x.cobertura?.tipos || {})) tipos.add(t);
    for (const [k, v] of Object.entries(x.cobertura?.teclas || {})) teclas[k] = (teclas[k] || 0) + v;
  }
  console.log("PROVA C:", JSON.stringify({ pistas: provaC.length, sequencias: seqs, linhas, diferentes: diffs, montouMais: mais, repeticoesBarra: reps, tiposCobertos: tipos.size, teclas, montagensV: mV, montagensC: mC }));
}

const controles = ler("controles.jsonl");
if (controles.length) {
  const por = {};
  for (const x of controles) {
    por[x.arvore] ??= { pistas: 0, sequencias: 0, diferentes: 0 };
    por[x.arvore].pistas++;
    por[x.arvore].sequencias += x.sequencias;
    por[x.arvore].diferentes += x.diferentes;
  }
  console.log("CONTROLES:", JSON.stringify(por));
}

const tempo = ler("chrome-tempo.jsonl");
if (tempo.length) {
  const grupos = {};
  for (const x of tempo) {
    const k = `${x.pista} ${x.cpuRate}x ${x.lado}`;
    (grupos[k] ??= []).push(x);
  }
  const out = {};
  for (const [k, xs] of Object.entries(grupos)) {
    out[k] = {
      n: xs.length,
      aposSoltarMedianaMs: mediana(xs.map((x) => x.aposSoltarMs)),
      aposSoltarTodos: xs.map((x) => x.aposSoltarMs),
      montagensMediana: mediana(xs.map((x) => x.montagens)),
      passos: xs[0].passos,
      load1: xs.map((x) => x.load1),
    };
  }
  console.log("TEMPO:", JSON.stringify(out, null, 2));
}
