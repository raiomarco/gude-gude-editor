// Os lotes da F144 e as unidades de cada um. uso: node lotes.mjs                      lista com o tempo estimado
//                                               node lotes.mjs <lote> [blocos] [de] [filtro]   as unidades, em JSON (para o lote.ps1)
import { pathToFileURL } from "node:url";
// Segundos por unidade (tempo: um bloco de 6 tomadas, com a régua). Ver «Estimativas» no README.
// Medido no 2º ensaio (23/12/2026), 1 bloco: Tudo Caro 4x 267 s, Cima4 4x 175 s. O resto é extrapolação: 198 canhões e 1x (67 s com 1 sítio em vez de 4),
// imagem com 4 sítios (40 s por 3 tomadas de 1 sítio) e controle com 2 (82 s em placa e 112 s em software com 1).
const SEG = { tempo: { "tudo-caro-4": 267, "cima4-4": 175, "canhoes-198-4": 175, "tudo-caro-1": 150, "cima4-1": 120, "canhoes-198-1": 120 }, imagem: 270, controle: 180 };
const tempo = (pista, cpu) => ({ tipo: "tempo", desc: `tempo ${pista} placa ${cpu}x`, casos: [[pista, "placa", String(cpu)]] });
// (giro: estimativa, nunca rodou: 7 s de régua + 4 tomadas de 3,4 s de Chrome, 12,6 s de gestos (10 ações, a 39 s por 31 ações no T1) e 2 s de trace)
const SEG_DO_GIRO = 79;
export const LOTES = {   // (na ordem em que decidem)
  // G1: a piora do giro segue o sítio ou a posição? G2: mais 8 blocos, só se o G1 der INCONCLUSIVO (decidir-giro.mjs)
  "G1": { tipo: "giro", desc: "giro tudo-caro placa 4x, ordem dos sítios sorteada", de: 1 }, "G2": { tipo: "giro", desc: "giro, blocos 9 a 16", de: 9 },
  "T1": tempo("tudo-caro", 4), "T2": tempo("cima4", 4),
  "I0": { tipo: "controle", desc: "imagem: erros plantados", casos: [["tudo-caro", "software"], ["cima4", "software"]] },
  "I1": { tipo: "imagem", desc: "imagem P contra C depois de cada edição", casos: ["tudo-caro", "cima4", "canhoes-198"].map((p) => [p, "software"]) },
  "R1": { tipo: "imagem", desc: "registro com placa, sem veredito", casos: [["tudo-caro", "placa"]] },
  "T3": tempo("canhoes-198", 4), "T4": tempo("tudo-caro", 1), "T5": tempo("cima4", 1), "T6": tempo("canhoes-198", 1),
};
export function unidades(nome, blocos = 3, de = 1, filtro = "") {
  const l = LOTES[nome]; if (!l) throw new Error("lote desconhecido: " + nome);
  if (l.tipo === "giro") return Array.from({ length: 8 }, (_, i) => String(l.de + i)).map((b) => ({ nome: `giro-tudo-caro-placa-4-${b.padStart(2, "0")}`, tipo: "tempo", roteiro: "giro.mjs", args: [b], tomadas: 4, seg: SEG_DO_GIRO }));   // (sempre 8: a regra foi escrita para 8 e 16)
  const casos = l.casos.filter((c) => c.join("-").includes(filtro)), us = [];
  if (l.tipo === "tempo") for (let b = de; b < de + blocos; b++) for (const c of casos) us.push({ nome: `tempo-${c.join("-")}-${String(b).padStart(2, "0")}`, tipo: "tempo", roteiro: "tempo.mjs", args: [String(b), ...c], tomadas: 6, seg: SEG.tempo[`${c[0]}-${c[2]}`] });
  else for (const c of casos) us.push({ nome: `${l.tipo}-${c.join("-")}`, tipo: l.tipo, roteiro: "imagem.mjs", args: [...c, ...(l.tipo === "controle" ? ["--controle"] : [])], tomadas: 0, seg: SEG[l.tipo] });
  return us;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [nome, b, de, filtro] = process.argv.slice(2), min = (us) => Math.ceil(us.reduce((s, u) => s + u.seg, 0) / 60 * 1.15) + 1;   // (15% de folga)
  if (nome) { const us = unidades(nome, Number(b || 3), Number(de || 1), filtro || ""); console.log(JSON.stringify({ lote: nome, desc: LOTES[nome].desc, minutos: min(us), unidades: us })); }
  else { let s = 0; for (const n of Object.keys(LOTES)) { const us = unidades(n), m = min(us); s += m; console.log([n, m + " min", us.length + " unidades", LOTES[n].desc].join("\t")); } console.log("total\t" + s + " min"); }
}
