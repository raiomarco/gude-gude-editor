// F195: resume todas as provas de imagem/comportamento em bancada/f195/provas/dados/.
// uso: node bancada/f195/provas/resumir.mjs
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("dados", import.meta.url));
const arquivos = readdirSync(dir).filter((a) => a.endsWith(".jsonl")).sort();

console.log("## Provas camada-ja.mjs (Provas 1, 3, 4, 5, 6 e ciclo de vida)\n");
console.log("| Arquivo | Janela (<150 vs V pos150 / >=150 / ab2) | <150 vs V vetor (px / % / max RGB) | Quedas (imgs / mV / mC / mQ) | Grande | Ciclo | OK |");
console.log("|---|---|---|---|---|---|---|");

let totalCamada = 0, okCamada = 0;
for (const a of arquivos.filter((x) => !x.startsWith("i184-"))) {
  const arr = readFileSync(path.join(dir, a), "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  const jan = arr.find((x) => x.tipo === "janela");
  const q = arr.find((x) => x.tipo === "quedas");
  const gr = arr.find((x) => x.tipo === "grande_demais");
  const ci = arr.find((x) => x.tipo === "ciclo");
  const ok = arr.length > 0 && arr.every((x) => x.ok);
  totalCamada++;
  if (ok) okCamada++;
  const jTxt = jan ? `(${jan.compJan.antes_q1_vs_V_pos150.n},${jan.compJan.antes_q5_vs_V_pos150.n}) / (${jan.compJan.depois_150.n},${jan.compJan.depois_262.n},${jan.compJan.depois_406.n}) / ${jan.compJan.ab2_depois_160.n}` : "—";
  const vTxt = jan ? `${jan.compJan.antes_q1_vs_V_vetor.n} (${jan.compJan.antes_q1_vs_V_vetor.pct}%, max ${jan.compJan.antes_q1_vs_V_vetor.maior})` : "—";
  const qTxt = q ? `(${q.compQueda.antes_queda.n},${q.compQueda.durante_queda.n},${q.compQueda.depois_queda.n}) / ${q.compQueda.montagensV} / ${q.compQueda.montagensC} / ${q.controlesQueda ? q.controlesQueda.montagensQ : "—"}` : "—";
  const grTxt = gr ? `${gr.compGr.antes.n}/${gr.compGr.depois.n} (m=${gr.compGr.mV}/${gr.compGr.mC})` : "—";
  const ciTxt = ci ? (ci.ok ? "10/10 = 0 px" : "FALHA") : "—";
  console.log(`| ${a} | ${jTxt} | ${vTxt} | ${qTxt} | ${grTxt} | ${ciTxt} | ${ok ? "OK" : "FALHA"} |`);
}

console.log(`\nResumo camada-ja.mjs: ${okCamada}/${totalCamada} OK.\n`);

console.log("## Provas roteiro-i184.mjs (Prova 2 e Prova 6: editor inteiro + Testar 2D/3D)\n");
console.log("| Arquivo | Base -> Cand | Cenas iguais | Ruído V2 | Pixel X | Mutante | Dados iguais | OK |");
console.log("|---|---|---|---|---|---|---|---|");

let totalI184 = 0, okI184 = 0;
for (const a of arquivos.filter((x) => x.startsWith("i184-"))) {
  const arr = readFileSync(path.join(dir, a), "utf8").trim().split("\n").filter(Boolean).map(JSON.parse);
  const fim = arr.at(-1);
  if (!fim?.resumo) continue;
  totalI184++;
  if (fim.passou) okI184++;
  const r = fim.resumo;
  const mut = r.mutante ? `${r.mutante.imagem} img / ${r.mutante.estado} est` : "—";
  console.log(`| ${a} | ${fim.base} -> ${fim.candidata} | ${r.imagem}/${r.cenas} (est ${r.estado}/${r.cenas}) | ${r.ruidoImagem}/${r.cenas} | ${r.pixel}/${r.cenas} | ${mut} | ${r.dadosIguais} | ${fim.passou ? "PASSOU" : "REPROVOU"} |`);
}
console.log(`\nResumo roteiro-i184.mjs: ${okI184}/${totalI184} PASSOU.`);
if (okCamada !== totalCamada || okI184 !== totalI184) process.exitCode = 1;
