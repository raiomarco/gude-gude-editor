// Os lotes da F143b e as unidades de cada um. uso: node lotes.mjs                              lista com o tempo estimado
//                                                node lotes.mjs <lote> [blocos] [de] [filtro]   as unidades, em JSON (para o lote.ps1)
import { pathToFileURL } from "node:url";
import { CASOS } from "./casos-imagem.mjs";
// Segundos de um bloco. Do ensaio de 22/12 (84,9 s para 6 tomadas): 3,4 s por Chrome + 7 s de régua; do clique a Largar, ~2 s com CPU 4×.
// Acrescento 0,6 s de margem no Início. Com CPU 1× não há medida: uso 1 s até Largar.
const segDoBloco = (bracos, [, , largada, , cpu, , espera, segundos]) => Math.ceil(7 + 2 * bracos.length * (3.4 + (Number(cpu) > 1 ? (largada === "inicio" ? 2.6 : 2) : 1) + Number(espera) / 1000 + Number(segundos)));
// caso: pista, modo, largada, motor, cpu, bolinhas, espera até Largar (ms), segundos de corrida
const tempo = (desc, bracos, blocos, casos, parar = false) => ({ tipo: "tempo", desc, bracos, blocos, casos: casos.map((c) => c.split(" ")), parar });
const imagem = (motor, dpr, nomes, seg) => ({ tipo: "imagem", desc: `imagem ${motor} DPR ${dpr}`, seg, casos: nomes.map((c) => [c, motor, String(dpr)]) });
const todos = Object.keys(CASOS), primeiros = ["canhoes-2d", "tc-2d-inicio", "tc-3d-checkpoint"];
export const LOTES = {
  // ---- os 60 minutos, nesta ordem
  "T1": tempo("Início, CPU 4×: decide se a frente continua", "PDE", 8, ["tudo-caro 2d inicio placa 4 200 0 3", "cima4 2d inicio placa 4 200 0 3"], true),
  "B0": { tipo: "controle", desc: "imagem em software: erros plantados", seg: 120, casos: [["canhoes-2d", "software", "1"]] },
  "B1": imagem("software", 1, primeiros, 120),
  "T2": tempo("checkpoint, CPU 4×, largando na hora: o caso do ensaio", "PCDE", 8, ["tudo-caro 3d checkpoint placa 4 30 0 3"]),
  "T3": tempo("Início, CPU 1×", "PDE", 8, ["tudo-caro 2d inicio placa 1 200 0 3"]),
  "T4": tempo("1.000 bolinhas, CPU 4×, 20 s", "PDE", 3, ["tudo-caro 2d inicio placa 4 1000 0 20"]),
  // ---- só se a frente continuar
  "T5": tempo("CPU 4×, 3D e checkpoint largando 3 s depois", "PDE", 8, ["tudo-caro 3d inicio placa 4 200 0 3", "cima4 3d inicio placa 4 200 0 3", "tudo-caro 3d checkpoint placa 4 30 3000 3", "cima4 2d checkpoint placa 4 30 0 3"]),
  "T6": tempo("CPU 1×, o resto", "PDE", 8, ["cima4 2d inicio placa 1 200 0 3", "tudo-caro 3d checkpoint placa 1 30 0 3"]),
  "T7": tempo("1.000 bolinhas na Cima4", "PDE", 8, ["cima4 2d inicio placa 4 1000 0 20"]),
  "B2": imagem("software", 1, todos.filter((c) => !primeiros.includes(c)), 120), "B3": imagem("placa", 1, todos, 180), "B4": imagem("software", 2, todos, 240), "B5": imagem("placa", 2, todos, 260),
  "C1": { tipo: "pagina", desc: "página: gestos com a grade pela metade", seg: 45, casos: [...["recomecar", "trocar", "sair"].flatMap((g) => [[g, "placa", "1", "tudo-caro", "2d", "D"], [g, "placa", "4", "tudo-caro", "3d", "D"]]), ["recomecar", "placa", "1", "tudo-caro", "2d", "S"]] },
};
export function unidades(nome, blocos = 0, de = 1, filtro = "") {
  // P30_<caso>_<placa|software>_<1|2>: tomadas extras só da P, para saber se um hash da candidata também sai nela (regra do AGENTS.md: 30, ou 300 se for raro)
  const extra = /^P(\d+)_([\w-]+)_(placa|software)_([12])$/.exec(nome);
  if (extra && CASOS[extra[2]]) return Array.from({ length: Math.ceil(extra[1] / 10) }, (_, i) => ({ nome: `imagem-${extra.slice(2).join("-")}-extra-${String(i + 1).padStart(2, "0")}`, tipo: "imagem", roteiro: "imagem.mjs", args: [...extra.slice(2), "--lados", Array(10).fill("P").join(",")], tomadas: 0, seg: 150 }));
  const l = LOTES[nome]; if (!l) throw new Error("lote desconhecido: " + nome);
  const casos = l.casos.filter((c) => c.join("-").includes(filtro)), us = [];
  // (bloco por fora, caso por dentro: as pistas se alternam e a parada cedo vê as duas)
  if (l.tipo === "tempo") for (let b = de; b < de + (blocos || l.blocos); b++) for (const c of casos) us.push({ nome: `${l.bracos}-${c.join("-")}-${String(b).padStart(2, "0")}`, tipo: "tempo", roteiro: "tempo.mjs", args: [String(b), l.bracos, ...c], tomadas: 2 * l.bracos.length, seg: segDoBloco(l.bracos, c) });
  else for (const c of casos) us.push({ nome: `${l.tipo}-${c.join("-")}`, tipo: l.tipo, roteiro: l.tipo === "pagina" ? "pagina.mjs" : "imagem.mjs", args: [...c, ...(l.tipo === "controle" ? ["--controle"] : [])], tomadas: 0, seg: l.seg });
  return us;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [nome, b, de, filtro] = process.argv.slice(2), min = (us) => Math.ceil(us.reduce((s, u) => s + u.seg, 0) / 60 * 1.1);   // (10% de folga)
  if (nome) { const us = unidades(nome, Number(b || 0), Number(de || 1), filtro || ""); console.log(JSON.stringify({ lote: nome, desc: LOTES[nome]?.desc || "tomadas extras da P", parar: !!LOTES[nome]?.parar, minutos: min(us), unidades: us })); }
  else for (const n of Object.keys(LOTES)) { const us = unidades(n); console.log([n, min(us) + " min", us.length + " unidades de " + us[0].seg + " s", LOTES[n].desc].join("\t")); }
}
