// E177 no Chrome: regra de decisão PRÉ-REGISTRADA EM 25/12/2026, ANTES DE QUALQUER LOTE NO ARC. Não mudar depois de ver dado.
// uso: node decidir.mjs [pasta=dados]        vereditos; sai com 1 se algum controle completo reprovou
//
// BLOCO: cada versão tem duas tomadas espelhadas (A B C C B A). Valor do bloco = média das duas. d = candidata − base, no mesmo bloco.
// RUÍDO = mediana de |1ª − 2ª| da mesma versão no mesmo bloco, sobre os blocos e as duas versões.
// GANHO ou PIORA = |mediana(d)| > ruído E pelo menos k(n) dos n blocos apontam para o mesmo lado, com k(n) o menor inteiro que o acaso
//   alcança em até 5% (6 de 6, 10 de 12). DENTRO DO RUÍDO = o resto. INCOMPLETO = menos blocos do que o lote pede (6).
// CONTROLES (um para abertura na Maratona, um para corrida de 20 s na Tudo Caro 1.000, ambos CPU 4x):
//   IGUAL (I contra B): cada medida tem de dar DENTRO DO RUÍDO. Se não der, aquela medida fica SEM VALIDADE no grupo.
//   ATRASO (A contra B): a medida que decide (*) tem de dar PIORA (+200 ms em criarMundo na abertura; +1,5 ms/passo na corrida).
//     Se não der, o grupo inteiro fica SEM VALIDADE (prova cega). Nas outras medidas, se o atraso não aparecer, «dentro do ruído»
//     sai marcado «sem poder». Controle reprovado repete UMA vez (+6 blocos = 12).
// FÍSICA IGUAL: assinaturas a cada 60 passos têm de bater entre todas as tomadas da mesma pista e bolinhas. Qualquer diferença anula o caso.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DE, FOTO, MINIMO_DE_PASSOS, ondeDifere } from "./tempo.mjs";

export const REPETE = 6;
export const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function minimo(n) { let p = 0, c = 1; for (let k = n; k >= 0; k--) { p += c / 2 ** n; if (p > 0.05) return k + 1; c = (c * k) / (n - k + 1); } return 0; }

const ABERTURA = "clique até o 1º quadro (ms)";
const FISICA = "física por passo, mesmo trecho (ms)";

// [medida, sentido de ganho (−1 = menor é melhor)]; a primeira é a que decide (*)
export const MEDIDAS = {
  abertura: [
    [ABERTURA, -1],
    ["maior intervalo desde o clique (ms)", -1],
    ["montagem da simulação (ms)", -1],
    ["Largar (ms)", -1],
  ],
  corrida: [
    [FISICA, -1],
    ["passos andados", 1],
    ["passos por quadro", 1],
    ["intervalo mediano (ms)", -1],
    ["intervalo P95 (ms)", -1],
    [ABERTURA, -1],
  ],
};

export const GRUPOS = [
  {
    nome: "abertura (clique até a corrida, CPU 4x)",
    lote: "abertura", cpu: 4,
    controle: { pista: "cima4", bracos: "BIA", base: "B" },
    provas: [
      { pista: "cima4", bracos: "VBN", pares: [["B", "N"], ["V", "N"], ["V", "B"]], blocos: 6 },
      { pista: "tudo-caro", bracos: "VBN", pares: [["B", "N"], ["V", "N"], ["V", "B"]], blocos: 6 },
    ],
  },
  {
    nome: "corrida de 20 s com 1.000 bolinhas (CPU 4x)",
    lote: "corrida", cpu: 4,
    controle: { pista: "tudo-caro", bracos: "BIA", base: "B" },
    provas: [
      { pista: "tudo-caro", bracos: "VBN", pares: [["B", "N"], ["V", "N"], ["V", "B"]], blocos: 6 },
    ],
  },
];

export function blocosDe(linhas, { lote, cpu, pista, bracos }) {
  const r = [];
  for (const [bloco, t] of Map.groupBy(
    linhas.filter((l) => l.tipo === "tomada" && l.lote === lote && l.cpu === cpu && l.pista === pista && l.bracos === bracos && typeof l.bloco === "number"),
    (l) => l.bloco
  )) {
    if (t.length !== 2 * bracos.length || [...bracos].some((b) => t.filter((x) => x.lado === b).length !== 2)) continue;
    const ate = lote === "corrida" ? Math.min(...t.map((x) => x.passosMs.length)) : 0;
    r.push({
      bloco, ate,
      tomadas: t.map((x) => ({
        lado: x.lado,
        v: {
          ...x.res,
          ...(lote === "corrida" ? { [FISICA]: ate - DE >= MINIMO_DE_PASSOS ? x.passosMs.slice(DE, ate).reduce((a, b) => a + b, 0) / (ate - DE) : null } : {}),
        },
      })),
    });
  }
  return r.sort((a, b) => a.bloco - b.bloco);
}

export function julgar(blocos, medida, sentido, de, para, pedidos) {
  const m = blocos.map((b) => [de, para].map((l) => b.tomadas.filter((t) => t.lado === l).map((t) => t.v[medida]))).filter((p) => p.flat().every((x) => Number.isFinite(x))), n = m.length;
  if (!n) return { estado: "INCOMPLETO", n, pedidos };
  const media = (x) => (x[0] + x[1]) / 2, d = m.map(([a, b]) => media(b) - media(a)), dif = med(d), ruido = med(m.flat().map((x) => Math.abs(x[0] - x[1]))), k = minimo(n);
  const lado = Math.sign(dif), doLado = d.filter((x) => Math.sign(x) === lado).length, real = Math.abs(dif) > ruido && doLado >= k;
  return { estado: n < pedidos ? "INCOMPLETO" : real ? (lado === sentido ? "GANHO" : "PIORA") : "DENTRO DO RUÍDO", n, pedidos, k, doLado, dif, ruido, min: Math.min(...d), max: Math.max(...d), de: med(m.map(([a]) => media(a))), para: med(m.map(([, b]) => media(b))) };
}

export function fisicaIgual(linhas, lote, pista) {
  const t = linhas.filter((l) => l.lote === lote && l.pista === pista && l.lado !== "X" && typeof l.bloco === "number" && l.assinaturas?.length);
  if (!t.length) return { ok: true, tomadas: 0, passos: 0 };
  const maior = t.reduce((a, b) => (b.assinaturas.length > a.assinaturas.length ? b : a));
  for (const x of t) {
    const p = ondeDifere(maior.assinaturas, x.assinaturas);
    if (p !== null) return { ok: false, texto: `${x.tomada} do bloco ${x.bloco} (${x.bracos}) se separa até o passo ${p}` };
  }
  return { ok: true, tomadas: t.length, passos: Math.min(...t.map((x) => x.assinaturas.length)) * FOTO };
}

export function decidir(linhas) {
  const saida = [];
  for (const g of GRUPOS) {
    const medidas = MEDIDAS[g.lote], { pista: pistaC, bracos, base } = g.controle;
    const bc = blocosDe(linhas, { ...g, pista: pistaC, bracos }), pedidos = bc.length > 6 ? 6 + REPETE : 6;
    const igual = medidas.map(([m, s]) => julgar(bc, m, s, base, "I", pedidos));
    const atraso = medidas.map(([m, s]) => julgar(bc, m, s, base, "A", pedidos));
    const cego = atraso[0].estado !== "PIORA", falta = [igual[0], atraso[0]].some((x) => x.estado === "INCOMPLETO");
    const controle = falta ? "INCOMPLETO" : cego ? "REPROVADO: não acusou o atraso" : igual[0].estado !== "DENTRO DO RUÍDO" ? "REPROVADO: igual contra igual deu diferença" : "APROVADO";
    const provas = g.provas.flatMap((p) => {
      const bs = blocosDe(linhas, { ...g, ...p }), f = fisicaIgual(linhas, g.lote, p.pista);
      return p.pares.map(([de, para]) => {
        const rs = medidas.map(([m, s]) => julgar(bs, m, s, de, para, p.blocos));
        const passos = rs[medidas.findIndex(([m]) => m === "passos andados")];
        return {
          pista: p.pista, de, para, fisica: f,
          medidas: medidas.map(([m], i) => {
            const r = rs[i], notas = [];
            let estado = r.estado;
            if (estado !== "INCOMPLETO") {
              if (!f.ok) estado = "SEM VALIDADE (física diferente)";
              else if (falta) notas.push("controle incompleto: ainda não vale");
              else if (cego) estado = "SEM VALIDADE (controle cego)";
              else if (igual[i].estado !== "DENTRO DO RUÍDO") estado = "SEM VALIDADE (igual contra igual deu diferença)";
              else if (estado === "DENTRO DO RUÍDO" && atraso[i].estado !== "PIORA") notas.push("sem poder: o atraso plantado também não apareceu");
              if (estado === "PIORA" && m.startsWith("intervalo") && passos?.estado === "GANHO") notas.push("o quadro passou a levar mais passos; a corrida anda mais");
            }
            return { medida: m, ...r, estado, notas };
          }),
        };
      });
    });
    saida.push({ grupo: g.nome, controle, blocosDoControle: bc.length, igual: medidas.map(([m], i) => ({ medida: m, ...igual[i] })), atraso: medidas.map(([m], i) => ({ medida: m, ...atraso[i] })), provas });
  }
  return saida;
}

export const ler = (pasta) => (existsSync(pasta) ? readdirSync(pasta) : []).filter((a) => a.endsWith(".jsonl")).sort().flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x)));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const linhas = ler(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url)))), r = decidir(linhas), f = (x) => (x > 0 ? "+" : "") + x.toFixed(2);
  const linha = (x, i) => `| ${i ? "" : "* "}${x.medida} | ${x.n ? `${x.de.toFixed(2)} → ${x.para.toFixed(2)} | ${f(x.dif)} [${f(x.min)}..${f(x.max)}] | ${x.ruido.toFixed(2)} | ${x.doLado} de ${x.n} (pede ${x.k})` : "sem dado | | |"} | ${x.estado}${x.estado === "INCOMPLETO" ? ` (${x.n} de ${x.pedidos})` : ""}${x.notas?.length ? "; " + x.notas.join("; ") : ""} |`;
  const tabela = (t, l) => console.log(`\n### ${t}\n\n| Medida (* decide) | Mediana dos blocos | Diferença [menor..maior] | Ruído | Blocos do mesmo lado | Veredito |\n|---|---|---|---|---|---|\n${l.map(linha).join("\n")}`);
  const ambientes = new Set(linhas.map((l) => `Chrome ${l.chrome}, ${l.renderer}, canvas ${l.canvas}`));
  console.log(`Tomadas lidas: ${linhas.length}. Ambientes: ${[...ambientes].join(" | ") || "nenhum"}`);
  for (const g of r) {
    console.log(`\n## ${g.grupo} — controle: ${g.controle} (${g.blocosDoControle} blocos)`);
    tabela("Controle IGUAL (B → I)", g.igual);
    tabela("Controle ATRASO (B → A)", g.atraso);
    for (const p of g.provas) tabela(`${p.pista}: ${p.de} → ${p.para} (física: ${p.fisica.ok ? `igual em ${p.fisica.tomadas} tomadas até passo ${p.fisica.passos}` : p.fisica.texto})`, p.medidas);
  }
  if (r.some((g) => g.controle.startsWith("REPROVADO"))) process.exitCode = 1;
}
