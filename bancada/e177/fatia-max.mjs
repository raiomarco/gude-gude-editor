// Mede a duração de cada fatia (uma linha de células = 1 yield de etapas()) em todas as 22 pistas.
// Reporta largura máxima em blocos (maior número de blocos numa faixa horizontal by),
// a mediana da mesma fatia mais lenta (sem ruído de GC) e o máximo absoluto por passagem.
// uso: node fatia-max.mjs <T> <saida-json>
import os from "node:os";
import { readFileSync as ler, writeFileSync as gravar } from "node:fs";
import { pathToFileURL } from "node:url";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);

const [T, outJson] = process.argv.slice(2);
const imp = (d, f) => import(pathToFileURL(`${T}/${d}/${f}`).href);
const [FM, B, { default: R }, { montarPistaDaBancada }] = await Promise.all([
  imp("M", "fisica.js"), imp("M", "blocos.js"), imp("M", "rapier2d-compat-0.14.0.es.js"), imp("ref", "bancada/pista.mjs"),
]);
await R.init();

const pistas = ler(`${T}/scripts/pistas.txt`, "utf8").trim().split(/\s+/).filter(Boolean);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const r3 = (x) => +x.toFixed(3);
const r1 = (x) => +x.toFixed(1);

// Aquece o JIT antes de medir
{
  const p = montarPistaDaBancada(B, "tudo-caro");
  const s = FM.criarMundo(R, p, { adiarCelulas: true });
  while (s.completarCelulas) s.completarCelulas(() => true);
  FM.liberar(s);
}

const linhas = [];
for (const pista of pistas) {
  const maximos = [], p99s = [], totais = [], porIndice = [];
  let nFatias = 0, blocos = 0, larguraMaxBlocos = 0, faixasBy = 0;
  for (let t = 0; t < 5; t++) {
    const p = montarPistaDaBancada(B, pista);
    const s = FM.criarMundo(R, p, { adiarCelulas: true });
    if (!s.celulas) { FM.liberar(s); break; }
    if (t === 0) {
      blocos = s.celulas.blocos.size;
      const c = s.celulas, porBy = new Map();
      const chaves = new Set(s.grade.keys());
      if (s.gradeDosPisos) for (const k of s.gradeDosPisos.keys()) chaves.add(k);
      const col0 = Math.floor(c.x1 / 120), lin0 = Math.floor(c.y1 / 120);
      const col1 = Math.floor((c.x1 + (c.nx - 0.5) * 15) / 120), lin1 = Math.floor((c.y1 + (c.ny - 0.5) * 15) / 120);
      for (const chave of chaves) {
        const ini = Math.max(lin0, chave - col1 * 65536), fim = Math.min(lin1, chave - col0 * 65536);
        for (let lin = chave - Math.floor((chave - ini) / 65536) * 65536; lin <= fim; lin += 65536) {
          const by = lin - lin0;
          porBy.set(by, (porBy.get(by) || 0) + 1);
        }
      }
      faixasBy = porBy.size;
      for (const n of porBy.values()) if (n > larguraMaxBlocos) larguraMaxBlocos = n;
    }
    const durs = [];
    const tTot0 = performance.now();
    let idx = 0;
    while (s.completarCelulas) {
      const t0 = performance.now();
      s.completarCelulas(() => true);
      const dt = performance.now() - t0;
      durs.push(dt);
      (porIndice[idx] ??= []).push(dt);
      idx++;
    }
    totais.push(performance.now() - tTot0);
    FM.liberar(s);
    nFatias = durs.length;
    durs.sort((a, b) => a - b);
    maximos.push(durs[durs.length - 1] || 0);
    p99s.push(durs[Math.min(durs.length - 1, Math.floor(durs.length * 0.99))] || 0);
  }
  if (!nFatias) continue;
  let maxMedPorFatia = 0, idxMaisLenta = 0;
  for (let i = 0; i < porIndice.length; i++) {
    const m = med(porIndice[i]);
    if (m > maxMedPorFatia) { maxMedPorFatia = m; idxMaisLenta = i; }
  }
  linhas.push({
    pista,
    blocos,
    faixasBy,
    larguraMaxBlocos,
    fatias: nFatias,
    totalMs: r1(med(totais)),
    p99Ms: r3(med(p99s)),
    maxMedPorFatiaMs: r3(maxMedPorFatia),
    idxMaisLenta,
    maxPassagemMedMs: r3(med(maximos)),
    maxPassagemAbsMs: r3(Math.max(...maximos)),
  });
}

linhas.sort((a, b) => b.maxMedPorFatiaMs - a.maxMedPorFatiaMs);
const maisLarga = [...linhas].sort((a, b) => b.larguraMaxBlocos - a.larguraMaxBlocos)[0];
const maisLentaPorMediana = linhas[0];
const saida = {
  data: new Date().toISOString(),
  node: process.version,
  cpu: os.cpus()[0]?.model,
  maisLarga,
  maisLentaPorMediana,
  passaDe4msNaMediana: maisLentaPorMediana.maxMedPorFatiaMs > 4,
  pistas: linhas,
};
gravar(outJson, JSON.stringify(saida, null, 2));
console.log(JSON.stringify({ maisLarga, maisLentaPorMediana, passaDe4msNaMediana: saida.passaDe4msNaMediana, top5: linhas.slice(0, 5) }, null, 2));
