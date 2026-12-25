// Os lotes da N173 e as unidades de cada um. uso: node lotes.mjs                              lista com o tempo estimado
//                                                node lotes.mjs <lote> [blocos] [de] [filtro]   as unidades, em JSON (para o lote.ps1)
import { pathToFileURL } from "node:url";
// Segundos de um bloco = régua + tomadas × (Chrome e montagem + corrida). Origem de cada número no RODAR.md.
const REGUA = 7, CHROME = 8.3, SEG = { "4": 15, "1": 10 }, TOMADA_DO_GIRO = 13;
const corrida = (cpu, bracos, pistas, blocos, desc) => ({ desc, blocos, unidade: (b) => pistas.map((p) => ({ nome: `roletas-${bracos}-${p}-${cpu}x-${b}`, tipo: "tempo", roteiro: "roletas/tempo.mjs", args: [String(Number(b)), bracos, p, "placa", cpu, String(SEG[cpu])], tomadas: 2 * bracos.length, seg: Math.ceil(REGUA + 2 * bracos.length * (CHROME + SEG[cpu])) })) });
const giro = (bracos, blocos, desc) => ({ desc, blocos, unidade: (b) => [{ nome: `giro-${bracos}-4x-${b}`, tipo: "tempo", roteiro: "giro/giro.mjs", args: [String(Number(b)), bracos, "placa", "4"], tomadas: 2 * bracos.length, seg: Math.ceil(REGUA + 2 * bracos.length * TOMADA_DO_GIRO) }] });
export const LOTES = {   // (na ordem em que rodam)
  "C4": corrida("4", "BIA", ["tudo-caro"], 6, "controles das roletas, CPU 4x"),
  "R4": corrida("4", "BN", ["tudo-caro", "roletas"], 6, "roletas: Tudo Caro e Roletas, CPU 4x"),
  "GC": giro("PIA", 6, "controles do giro"),
  "G": giro("VPC", 8, "giro da F144 no ponto 1"),
  "M4": corrida("4", "BN", ["cima4"], 6, "roletas: Maratona, CPU 4x"),
  "C1": corrida("1", "BIA", ["tudo-caro"], 6, "controles das roletas, CPU 1x"),
  "R1": corrida("1", "BN", ["tudo-caro", "roletas"], 6, "roletas: Tudo Caro e Roletas, CPU 1x"),
  "M1": corrida("1", "BN", ["cima4"], 6, "roletas: Maratona, CPU 1x"),
};
// Dois comandos para a janela: entre um e outro, ler os controles
export const PARTES = { "parte1": ["C4", "R4", "GC", "G"], "parte2": ["M4", "C1", "R1", "M1"] };
export function unidades(nome, blocos = 0, de = 1, filtro = "") {
  if (PARTES[nome]) return PARTES[nome].flatMap((l) => unidades(l, 0, 1, filtro));
  const l = LOTES[nome]; if (!l) throw new Error("lote desconhecido: " + nome);
  return Array.from({ length: blocos || l.blocos }, (_, i) => String(de + i).padStart(2, "0")).flatMap(l.unidade).filter((u) => u.nome.includes(filtro));
}
export const minutos = (us) => Math.ceil(us.reduce((s, u) => s + u.seg, 0) / 60);
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [nome, b, de, filtro] = process.argv.slice(2);
  if (nome) { const us = unidades(nome, Number(b || 0), Number(de || 1), filtro || ""); console.log(JSON.stringify({ lote: nome, desc: LOTES[nome]?.desc || PARTES[nome].join(", "), minutos: minutos(us), unidades: us })); }
  else for (const n of [...Object.keys(LOTES), ...Object.keys(PARTES)]) { const us = unidades(n); console.log([n, minutos(us) + " min", us.length + " unidades de " + us[0].seg + " s", LOTES[n]?.desc || PARTES[n].join(", ")].join("\t")); }
}
