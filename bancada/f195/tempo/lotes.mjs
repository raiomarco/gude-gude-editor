// F195 no Chrome: lotes para o arc (Windows). Cada unidade é 1 bloco espelhado (A B B A ou A B C C B A).
// uso: node lotes.mjs [lote] [blocos] [deBloco] [filtro]
import { pathToFileURL } from "node:url";

const REGUA = 12;
const blocoDe = (motor, cpu, bracos, pistas, blocos, segTomada, desc) => ({
  desc, blocos,
  unidade: (b) => pistas.map((pista) => ({
    nome: `${motor}-${cpu}x-${bracos}-${pista}-b${b}`,
    tipo: "tempo",
    tomadas: 2 * bracos.length,
    roteiro: "tempo.mjs",
    args: [String(Number(b)), bracos, pista, motor, String(cpu), "200"],
    seg: Math.ceil(REGUA + 2 * bracos.length * segTomada),
  })),
});

export const LOTES = {
  // Com placa (RTX 5090): controles + provas, CPU 4x e 1x
  CP4: blocoDe("placa", 4, "VIA", ["cima1"], 6, 6, "controle placa 4x (VIA, cima1)"),
  PP4: blocoDe("placa", 4, "VC", ["cima1", "tudo-caro"], 6, 15, "placa 4x: v2.97 -> camada-ja"),
  PM4: blocoDe("placa", 4, "BM", ["cima1", "tudo-caro"], 6, 8, "placa 4x: integracao-32 -> camada-ja"),
  CP1: blocoDe("placa", 1, "VIA", ["cima1"], 6, 5, "controle placa 1x (VIA, cima1)"),
  PP1: blocoDe("placa", 1, "VC", ["cima1", "tudo-caro"], 6, 8, "placa 1x: v2.97 -> camada-ja"),
  PM1: blocoDe("placa", 1, "BM", ["cima1", "tudo-caro"], 6, 6, "placa 1x: integracao-32 -> camada-ja"),
  // Sem placa (SwiftShader): controles + provas, CPU 4x e 1x
  CS4: blocoDe("software", 4, "VIA", ["cima1"], 6, 7, "controle software 4x (VIA, cima1)"),
  PS4: blocoDe("software", 4, "VC", ["cima1", "tudo-caro"], 6, 16, "software 4x: v2.97 -> camada-ja"),
  SM4: blocoDe("software", 4, "BM", ["cima1", "tudo-caro"], 6, 9, "software 4x: integracao-32 -> camada-ja"),
  CS1: blocoDe("software", 1, "VIA", ["cima1"], 6, 5, "controle software 1x (VIA, cima1)"),
  PS1: blocoDe("software", 1, "VC", ["cima1", "tudo-caro"], 6, 9, "software 1x: v2.97 -> camada-ja"),
  SM1: blocoDe("software", 1, "BM", ["cima1", "tudo-caro"], 6, 6, "software 1x: integracao-32 -> camada-ja"),
};

// Dividido em 2 partes de <= 45 min cada (ou 4 partes menores) para caber com folga em qualquer janela do arc.
export const PARTES = {
  placa4x: ["CP4", "PP4", "PM4"],
  placa1x: ["CP1", "PP1", "PM1"],
  software4x: ["CS4", "PS4", "SM4"],
  software1x: ["CS1", "PS1", "SM1"],
  placa: ["CP4", "PP4", "PM4", "CP1", "PP1", "PM1"],
  software: ["CS4", "PS4", "SM4", "CS1", "PS1", "SM1"],
};

export function unidades(nome, blocos = 0, de = 1, filtro = "") {
  if (PARTES[nome]) return PARTES[nome].flatMap((l) => unidades(l, 0, 1, filtro));
  const l = LOTES[nome];
  if (!l) throw new Error("lote desconhecido: " + nome);
  return Array.from({ length: blocos || l.blocos }, (_, i) => String(de + i).padStart(2, "0"))
    .flatMap(l.unidade)
    .filter((u) => u.nome.includes(filtro));
}
export const minutos = (us) => Math.ceil(us.reduce((s, u) => s + u.seg, 0) / 60);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [nome, b, de, filtro] = process.argv.slice(2);
  if (nome) {
    const us = unidades(nome, Number(b || 0), Number(de || 1), filtro || "");
    console.log(JSON.stringify({ lote: nome, desc: LOTES[nome]?.desc || PARTES[nome].join(", "), minutos: minutos(us), unidades: us }));
  } else {
    for (const n of [...Object.keys(LOTES), ...Object.keys(PARTES)]) {
      const us = unidades(n);
      console.log([n, minutos(us) + " min", us.length + " unidades", LOTES[n]?.desc || PARTES[n].join(", ")].join("\t"));
    }
  }
}
