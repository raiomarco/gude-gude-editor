// Lotes da E177 no Chrome (cabe em <= 60 min).
// uso: node lotes.mjs                              lista com tempo estimado
//      node lotes.mjs <lote> [blocos] [de] [filtro]   as unidades em JSON (para lote.ps1)
import { pathToFileURL } from "node:url";

// Estimativas conservadoras em segundos por bloco (régua 7 s + 2 × braços × (Chrome + montagem + corrida)).
// Ajustáveis só antes de rodar os lotes, a partir do ensaio de 1 tomada no arc.
const REGUA = 7;
const blocoDe = (tipo, bracos, pistas, blocos, bolinhas, seg, segTomada, desc) => ({
  desc, blocos,
  unidade: (b) => pistas.map((p) => ({
    nome: `${tipo}-${bracos}-${p}-4x-${b}`,
    tipo: "tempo",
    roteiro: "tempo.mjs",
    args: [tipo, String(Number(b)), bracos, p, "placa", "4", String(bolinhas), String(seg)],
    tomadas: 2 * bracos.length,
    seg: Math.ceil(REGUA + 2 * bracos.length * segTomada),
  })),
});

export const LOTES = {
  // Pergunta 1: tempo do clique até a corrida (CPU 4x antes do clique, 200 bolinhas, 3 s)
  // Calibrado pelo ensaio no arc (25/12): V leva ~14 s montando a 4x (~21 s/tomada); B/N/I/A ~8 s/tomada.
  CA: blocoDe("abertura", "BIA", ["cima4"], 6, 200, 3, 8, "controle da abertura (Maratona, CPU 4x)"),
  A4: blocoDe("abertura", "VBN", ["cima4", "tudo-caro"], 6, 200, 3, 13, "abertura: Maratona e Tudo Caro, V vs B vs N, CPU 4x"),
  // Pergunta 2: passos em 20 s com 1.000 bolinhas (CPU 4x antes do clique)
  // Calibrado pelo ensaio no arc (25/12): V ~39 s/tomada (14,8 s montagem + 20 s corrida + 4 s Chrome); B/N/I/A ~25,5 s/tomada.
  CC: blocoDe("corrida", "BIA", ["tudo-caro"], 6, 1000, 20, 25.5, "controle da corrida de 20 s (Tudo Caro 1.000, CPU 4x)"),
  T4: blocoDe("corrida", "VBN", ["tudo-caro"], 6, 1000, 20, 30, "corrida de 20 s: Tudo Caro 1.000, V vs B vs N, CPU 4x"),
};

// «tudo» cabe numa janela de 60 min (58 min previstos, sem descarte).
export const PARTES = {
  controles: ["CA", "CC"],
  provas: ["A4", "T4"],
  tudo: ["CA", "A4", "CC", "T4"],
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
