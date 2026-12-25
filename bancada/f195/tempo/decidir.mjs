// F195 no Chrome: regra de decisão PRÉ-REGISTRADA EM 25/12/2026, ANTES DE QUALQUER MEDIÇÃO DE TEMPO.
// Não mudar depois de ver dado.
// uso: node decidir.mjs [pasta=dados]     vereditos; sai com 1 se algum controle completo reprovou
//
// BLOCO: cada versão tem duas tomadas espelhadas no bloco (A B B A, ou A B C C B A nos controles).
//   Valor do bloco = média das duas tomadas. d = candidata − base, no mesmo bloco.
// RUÍDO = mediana de |1ª − 2ª| da mesma versão no mesmo bloco, sobre todos os blocos e as duas versões.
// GANHO ou PIORA = |mediana(d)| > ruído E pelo menos k(n) dos n blocos apontam para o mesmo lado,
//   onde k(n) é o menor inteiro que o acaso (sinal 50/50) alcança em até 5% (6 de 6, 7 de 8, 10 de 12).
// DENTRO DO RUÍDO = o resto. INCOMPLETO = menos blocos do que o pedido (6 no arc; 12 se controle repetido).
// CONTROLES (um por motor × CPU, em Tudo Caro):
//   IGUAL (I contra V): cada medida tem de dar DENTRO DO RUÍDO. Se não der, aquela medida fica SEM VALIDADE no grupo.
//   ATRASO (A contra V, +120 ms em 4x ou +40 ms em 1x na 1ª chamada de desenharSimples de cada abertura):
//     as 4 medidas principais (*) têm de dar PIORA. Se a principal (1ª: simulação pronta) não der PIORA,
//     o grupo inteiro fica SEM VALIDADE (controle cego). Nas outras medidas, se o atraso não aparecer,
//     «dentro do ruído» sai marcado «sem poder». Controle reprovado repete UMA vez (+6 blocos = 12).
// PIORA NO 1º QUADRO: 1ª e 2ª aberturas têm medida própria de 1º quadro (*). Se der PIORA, mesmo que
//   simulação pronta dê GANHO, o relatório acusa explicitamente a piora no 1º quadro.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPETE = 6;
export const PEDIDOS = 6;
export const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function minimo(n) { let p = 0, c = 1; for (let k = n; k >= 0; k--) { p += c / 2 ** n; if (p > 0.05) return k + 1; c = (c * k) / (n - k + 1); } return 0; }

// [medida, sentido (−1 = menor é melhor), decide]
export const MEDIDAS = [
  ["1ª: clique até 1º quadro (ms)", -1, true],
  ["1ª: clique até simulação pronta (ms)", -1, true],
  ["2ª: clique até 1º quadro (ms)", -1, true],
  ["2ª: clique até simulação pronta (ms)", -1, true],
  ["1ª: até teste.sim pronto (ms)", -1, false],
  ["2ª: até teste.sim pronto (ms)", -1, false],
  ["1ª: maior bloqueio (ms)", -1, false],
  ["2ª: maior bloqueio (ms)", -1, false],
];

const grupoMotorCpu = (motor, cpu) => ({
  nome: `${motor}, CPU ${cpu}x`,
  motor, cpu,
  controle: { pista: "cima1", bracos: "VIA", base: "V" },
  provas: [
    { pista: "cima1", bracos: "VC", de: "V", para: "C", blocos: PEDIDOS },
    { pista: "tudo-caro", bracos: "VC", de: "V", para: "C", blocos: PEDIDOS },
    { pista: "cima1", bracos: "BM", de: "B", para: "M", blocos: PEDIDOS },
    { pista: "tudo-caro", bracos: "BM", de: "B", para: "M", blocos: PEDIDOS },
  ],
});

export const GRUPOS = [
  grupoMotorCpu("placa", 4),
  grupoMotorCpu("placa", 1),
  grupoMotorCpu("software", 4),
  grupoMotorCpu("software", 1),
];

export function blocosDe(linhas, { motor, cpu, pista, bracos }) {
  const r = [];
  for (const [bloco, t] of Map.groupBy(
    linhas.filter((l) => l.tipo === "tomada" && l.motor === motor && l.cpu === cpu && l.pista === pista && l.bracos === bracos && typeof l.bloco === "number"),
    (l) => l.bloco
  )) {
    if (t.length !== 2 * bracos.length || [...bracos].some((b) => t.filter((x) => x.lado === b).length !== 2)) continue;
    r.push({ bloco, tomadas: t.map((x) => ({ lado: x.lado, v: x.res })) });
  }
  return r.sort((a, b) => a.bloco - b.bloco);
}

export function julgar(blocos, medida, sentido, de, para, pedidos) {
  const m = blocos.map((b) => [de, para].map((l) => b.tomadas.filter((t) => t.lado === l).map((t) => t.v[medida]))).filter((p) => p.flat().every((x) => Number.isFinite(x))), n = m.length;
  if (!n) return { estado: "INCOMPLETO", n, pedidos };
  const media = (x) => (x[0] + x[1]) / 2, d = m.map(([a, b]) => media(b) - media(a)), dif = med(d);
  const ruido = med(m.flat().map((x) => Math.abs(x[0] - x[1]))), k = minimo(n);
  const lado = Math.sign(dif), doLado = d.filter((x) => Math.sign(x) === lado).length, real = Math.abs(dif) > ruido && doLado >= k;
  return {
    estado: n < pedidos ? "INCOMPLETO" : real ? (lado === sentido ? "GANHO" : "PIORA") : "DENTRO DO RUÍDO",
    n, pedidos, k, doLado, dif, ruido, min: Math.min(...d), max: Math.max(...d),
    de: med(m.map(([a]) => media(a))), para: med(m.map(([, b]) => media(b))),
  };
}

export function decidir(linhas) {
  const saida = [];
  for (const g of GRUPOS) {
    const { pista: pistaC, bracos, base } = g.controle;
    const bc = blocosDe(linhas, { ...g, pista: pistaC, bracos });
    const pedidos = bc.length > PEDIDOS ? PEDIDOS + REPETE : PEDIDOS;
    const igual = MEDIDAS.map(([m, s]) => julgar(bc, m, s, base, "I", pedidos));
    const atraso = MEDIDAS.map(([m, s]) => julgar(bc, m, s, base, "A", pedidos));
    // As 4 medidas que decidem (índices 0..3): se qualquer uma estiver incompleta, controle incompleto;
    // se 1ª simulação pronta (índice 1) não acusar atraso, controle cego; se igual der diferença em alguma das 4, reprovado.
    const falta = [0, 1, 2, 3].some((i) => igual[i].estado === "INCOMPLETO" || atraso[i].estado === "INCOMPLETO");
    const cego = !falta && atraso[1].estado !== "PIORA";
    const igualRuim = !falta && [0, 1, 2, 3].some((i) => igual[i].estado !== "DENTRO DO RUÍDO");
    const controle = falta ? "INCOMPLETO" : cego ? "REPROVADO: não acusou o atraso" : igualRuim ? "REPROVADO: igual contra igual deu diferença" : "APROVADO";

    const provas = g.provas.map((p) => {
      const bs = blocosDe(linhas, { ...g, ...p });
      const rs = MEDIDAS.map(([m, s]) => julgar(bs, m, s, p.de, p.para, p.blocos));
      return {
        pista: p.pista, de: p.de, para: p.para,
        medidas: MEDIDAS.map(([m, , decide], i) => {
          const r = rs[i], notas = [];
          let estado = r.estado;
          if (estado !== "INCOMPLETO") {
            if (falta) notas.push("controle incompleto: ainda não vale");
            else if (cego) estado = "SEM VALIDADE (controle cego)";
            else if (igual[i].estado !== "DENTRO DO RUÍDO") estado = "SEM VALIDADE (igual contra igual deu diferença)";
            else if (estado === "DENTRO DO RUÍDO" && atraso[i].estado !== "PIORA") notas.push("sem poder: o atraso plantado também não apareceu");
          }
          if (decide && m.includes("1º quadro") && estado === "PIORA") notas.push("1º quadro ficou mais lento");
          return { medida: m, decide, ...r, estado, notas };
        }),
      };
    });
    saida.push({
      grupo: g.nome, motor: g.motor, cpu: g.cpu, controle, blocosDoControle: bc.length,
      igual: MEDIDAS.map(([m, , decide], i) => ({ medida: m, decide, ...igual[i] })),
      atraso: MEDIDAS.map(([m, , decide], i) => ({ medida: m, decide, ...atraso[i] })),
      provas,
    });
  }
  return saida;
}

export const ler = (pasta) => (existsSync(pasta) ? readdirSync(pasta) : [])
  .filter((a) => a.endsWith(".jsonl")).sort()
  .flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const linhas = ler(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url))));
  const r = decidir(linhas), f = (x) => (x > 0 ? "+" : "") + x.toFixed(1);
  const linha = (x) => `| ${x.decide ? "* " : ""}${x.medida} | ${x.n ? `${x.de.toFixed(1)} → ${x.para.toFixed(1)} | ${f(x.dif)} [${f(x.min)}..${f(x.max)}] | ${x.ruido.toFixed(1)} | ${x.doLado}/${x.n} (pede ${x.k})` : "sem dado | | | |"} | ${x.estado}${x.estado === "INCOMPLETO" ? ` (${x.n}/${x.pedidos})` : ""}${x.notas?.length ? "; " + x.notas.join("; ") : ""} |`;
  const tabela = (t, l) => console.log(`\n### ${t}\n\n| Medida (* decide) | Mediana | Diferença [min..max] | Ruído | Blocos | Veredito |\n|---|---|---|---|---|---|\n${l.map(linha).join("\n")}`);
  const ambientes = new Set(linhas.map((l) => `${l.host || "?"}: Chrome ${l.chrome}, ${l.renderer}, canvas ${l.canvas}`));
  console.log(`Tomadas lidas: ${linhas.length}. Ambientes: ${[...ambientes].join(" | ") || "nenhum"}`);
  for (const g of r) {
    const temDado = g.blocosDoControle > 0 || g.provas.some((p) => p.medidas[0].n > 0);
    if (!temDado) continue;
    console.log(`\n## ${g.grupo} — controle: ${g.controle} (${g.blocosDoControle} blocos)`);
    if (g.blocosDoControle > 0) {
      tabela("Controle IGUAL (V → I)", g.igual.slice(0, 4));
      tabela("Controle ATRASO (V → A)", g.atraso.slice(0, 4));
    }
    for (const p of g.provas) if (p.medidas[0].n > 0) tabela(`${p.pista}: ${p.de} → ${p.para}`, p.medidas);
  }
  if (r.some((g) => g.controle.startsWith("REPROVADO"))) process.exitCode = 1;
}
