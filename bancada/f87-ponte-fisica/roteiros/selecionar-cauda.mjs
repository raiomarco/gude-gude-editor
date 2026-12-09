import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const [medidasArquivo, pastaTraces, pastaSaida] = process.argv.slice(2);
const medidas = fs.readFileSync(medidasArquivo, "utf8").trim().split("\n").map(JSON.parse);
fs.mkdirSync(pastaSaida, { recursive: true });
for (const tomada of medidas) {
  const nome = `trace-${tomada.perfil ?? "a"}-${tomada.caso}-${tomada.par}-${tomada.id}.json`;
  const dados = JSON.parse(fs.readFileSync(path.join(pastaTraces, nome), "utf8"));
  assert(dados.traceEvents.length > 0);
  const janelas = tomada.cauda.map(q => ({
    quadro: q.quadro, passo: q.passo, de: q.tsDe, ate: q.tsAte,
  }));
  const deveGuardar = e => e.ph === "M" || janelas.some(j =>
    e.ts <= j.ate && e.ts + (e.dur ?? 0) >= j.de);
  const reduzido = { ...dados, traceEvents: dados.traceEvents.filter(deveGuardar), janelas };
  fs.writeFileSync(path.join(pastaSaida, nome + ".gz"), gzipSync(JSON.stringify(reduzido)));
}
