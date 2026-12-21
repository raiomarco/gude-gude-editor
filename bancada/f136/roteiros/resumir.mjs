// F136 — Formata a tabela de ganho (mediana dos 7 trios A/B/A') a partir de dados/ganho.jsonl.
import { readFileSync } from "node:fs";

const arq = process.argv[2] || new URL("../dados/ganho.jsonl", import.meta.url).pathname;
const linhas = readFileSync(arq, "utf8").trim().split("\n").map((l) => JSON.parse(l));

const amb = linhas.find((x) => x.meta === "ambiente");
if (amb) {
  console.log(`# Ambiente: Chromium ${amb.chromium}, headless=${amb.headless}, canvas2d=${amb.canvas2d}, renderer=${amb.renderer}`);
}

console.log([
  "pista", "blocos", "encaixe", "load1_med",
  "ima_M_ms", "ima_B_ms", "ima_ganho_%", "ima_ruido_%",
  "quadro_M_ms", "quadro_B_ms", "quadro_ganho_%", "quadro_ruido_%",
].join("\t"));

for (const item of linhas) {
  if (item.prova !== "ganho") continue;
  const r = item.resumo;
  console.log([
    item.pista,
    item.blocos,
    item.encaixe ? "com" : "sem",
    r.load1Mediana.toFixed(2),
    r.ima.M.toFixed(3),
    r.ima.B.toFixed(3),
    r.ima.ganhoMediana.toFixed(2),
    r.ima.ruidoMediana.toFixed(2),
    r.quadro.M.toFixed(3),
    r.quadro.B.toFixed(3),
    r.quadro.ganhoMediana.toFixed(2),
    r.quadro.ruidoMediana.toFixed(2),
  ].join("\t"));
}
