// Leitura de uma série do PR 33. Linha inválida só é aceita (com aviso) se for a última, cortada no meio da
// gravação, ou se a seguinte for o registro `truncada` que a retomada deixa. Em outro lugar, é erro.
import { appendFileSync, existsSync, readFileSync } from "node:fs";

export function lerSerie(arq, avisar = console.error) {
  const texto = readFileSync(arq, "utf8"), brutas = texto.split("\n").map((l) => l.replace(/\r$/, "")).filter(Boolean), linhas = [];
  let cortada = false;
  const tentar = (l) => { try { const r = JSON.parse(l); return r && typeof r === "object" ? r : null; } catch { return null; } };
  brutas.forEach((l, i) => {
    const r = tentar(l), ultima = i === brutas.length - 1;
    if (r) { linhas.push(r); return; }
    if (!ultima && tentar(brutas[i + 1])?.tipo !== "truncada") throw new Error(`${arq}: linha ${i + 1} inválida no meio do arquivo`);
    avisar(`AVISO: ${arq}: linha ${i + 1} truncada, ignorada`);
    if (ultima) cortada = true;
  });
  return { linhas, cortada, semQuebra: texto.length > 0 && !texto.endsWith("\n") };
}
// Antes de continuar gravando: fecha a linha cortada e registra. Não altera o que já está no arquivo.
export function abrirParaContinuar(arq) {
  if (!existsSync(arq)) return [];
  const s = lerSerie(arq);
  if (s.semQuebra) appendFileSync(arq, "\n");
  if (s.cortada) appendFileSync(arq, JSON.stringify({ tipo: "truncada", hora: new Date().toISOString() }) + "\n");
  return s.linhas;
}
