// Os lotes da F143 e as unidades de cada um. uso: node lotes.mjs                      lista com o tempo estimado
//                                               node lotes.mjs <lote> [blocos] [de] [filtro]   as unidades, em JSON (para o lote.ps1)
import { pathToFileURL } from "node:url";
import { CASOS } from "./casos-imagem.mjs";
// Segundos por bloco de 6 tomadas. Medido no ensaio: 85 s (Tudo Caro, 3D, checkpoint, placa, 4x), mais ~6 s para a grade da C terminar. O de 1x é estimativa.
const segDoBloco = (cpu) => (Number(cpu) > 1 ? 95 : 60);
const tempo = (pista, motor, cpu) => ({ tipo: "tempo", desc: `tempo ${pista} ${motor} ${cpu}x`, casos: ["2d", "3d"].flatMap((m) => ["inicio", "checkpoint"].map((l) => [pista, m, l, motor, String(cpu)])) });
const imagem = (motor, dpr, nomes, seg) => ({ tipo: "imagem", desc: `imagem ${motor} DPR ${dpr}`, seg, casos: nomes.map((c) => [c, motor, String(dpr)]) });
const todos = Object.keys(CASOS);
export const LOTES = {
  "A1": tempo("tudo-caro", "placa", 4), "A2": tempo("cima4", "placa", 4), "A3": tempo("longa", "placa", 4), "A4": tempo("tudo-caro", "software", 4),
  "A5": tempo("tudo-caro", "placa", 1), "A6": tempo("cima4", "placa", 1), "A7": tempo("longa", "placa", 1),
  "B0": { tipo: "controle", desc: "imagem: erros plantados", seg: 120, casos: ["software", "placa"].flatMap((m) => ["canhoes-2d", "tc-3d-inicio"].map((c) => [c, m, "1"])) },
  "B1": imagem("placa", 1, todos, 90), "B2": imagem("software", 1, todos, 120), "B3": imagem("placa", 2, todos, 130), "B4": imagem("software", 2, todos, 240),
  "C1": { tipo: "pagina", desc: "página: gestos com a grade pela metade", seg: 25, casos: ["recomecar", "trocar", "sair"].flatMap((g) => [[g, "placa", "1", "tudo-caro", "2d"], [g, "placa", "4", "tudo-caro", "3d"], [g, "software", "4", "longa", "2d"]]) },
};
export function unidades(nome, blocos = 4, de = 1, filtro = "") {
  // P30_<caso>_<placa|software>_<1|2>: tomadas extras só da P, para saber se um hash da C também sai nela (regra do AGENTS.md: 30, ou 300 se for raro)
  const extra = /^P(\d+)_([\w-]+)_(placa|software)_([12])$/.exec(nome);
  if (extra && CASOS[extra[2]]) return Array.from({ length: Math.ceil(extra[1] / 10) }, (_, i) => ({ nome: `imagem-${extra.slice(2).join("-")}-extra-${String(i + 1).padStart(2, "0")}`, tipo: "imagem", roteiro: "imagem.mjs", args: [...extra.slice(2), "--lados", Array(10).fill("P").join(",")], tomadas: 0, seg: 150 }));
  const l = LOTES[nome]; if (!l) throw new Error("lote desconhecido: " + nome);
  const casos = l.casos.filter((c) => c.join("-").includes(filtro)), us = [];
  if (l.tipo === "tempo") for (let b = de; b < de + blocos; b++) for (const c of casos) us.push({ nome: `${c.join("-")}-${String(b).padStart(2, "0")}`, tipo: "tempo", roteiro: "tempo.mjs", args: [String(b), ...c], tomadas: 6, seg: segDoBloco(c[4]) });
  else for (const c of casos) us.push({ nome: `${l.tipo}-${c.join("-")}`, tipo: l.tipo, roteiro: l.tipo === "pagina" ? "pagina.mjs" : "imagem.mjs", args: [...c, ...(l.tipo === "controle" ? ["--controle"] : [])], tomadas: 0, seg: l.seg });
  return us;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [nome, b, de, filtro] = process.argv.slice(2), min = (us) => Math.ceil(us.reduce((s, u) => s + u.seg, 0) / 60 * 1.15) + 1;   // (15% de folga)
  if (nome) { const us = unidades(nome, Number(b || 4), Number(de || 1), filtro || ""); console.log(JSON.stringify({ lote: nome, desc: LOTES[nome]?.desc || "tomadas extras da P", minutos: min(us), unidades: us })); }
  else { let s = 0; for (const n of Object.keys(LOTES)) { const us = unidades(n), m = min(us); s += m; console.log([n, m + " min", us.length + " unidades", LOTES[n].desc].join("\t")); } console.log("total\t" + s + " min"); }
}
