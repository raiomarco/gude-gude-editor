// F144, a regra do lote do giro. ESCRITA EM 23/12/2026, ANTES DE QUALQUER TOMADA. Não mudar depois de ver dado.
// uso: node decidir-giro.mjs [pasta=dados]        1ª linha: o veredito; depois, os números que o sustentam e as tabelas
//
// A medida é a do T1: do evento ao pixel do quadro, ao girar. d = média das 2 tomadas da C − média das 2 da P, no mesmo bloco, sítio e posição.
// Ruído = mediana de |1ª − 2ª| da mesma versão no mesmo bloco. «Piora» num conjunto de n blocos = a mediana de d passa do ruído E pelo menos k(n)
// blocos dão d > 0, com k(n) o menor número que o acaso alcança em até 5% das vezes (7 de 8; 12 de 16).
//   SÍTIO:   o sítio 1 piora nos n blocos, e a mediana dele passa do ruído também só nos blocos em que ele NÃO está na posição 1 (a do T1), com pelo
//            menos 80% deles acima de zero.
//   POSIÇÃO: quem está na posição 1 piora em relação a ele mesmo nas outras posições. Em cada bloco: d do sítio que está na posição 1, menos a mediana
//            de d desse mesmo sítio fora dela. (Comparar com zero não serve: o sítio 3 ganha ~70 ms, e o ganho esconderia a posição.)
// SEGUE O SÍTIO 1 = só a primeira. SEGUE A POSIÇÃO = só a segunda. OS DOIS = as duas.
// NÃO HÁ PIORA = nenhuma das duas, e o k-ésimo menor valor (limite de cima da mediana, 95%) fica abaixo de 17 ms, a menor piora do T1, tanto no sítio 1
// quanto na posição 1. INCONCLUSIVO = o resto: aí, e só aí, roda o G2 (blocos 9 a 16), e a mesma regra vale com os 16. Depois disso não há G3.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
export const BLOCOS = 8, SITIO = 1, POSICAO = 1, MENOR_PIORA_DO_T1 = 17;
export const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export function minimo(n) { let p = 0, c = 1; for (let k = n; k >= 0; k--) { p += c / 2 ** n; if (p > 0.05) return k + 1; c = (c * k) / (n - k + 1); } return 0; }
// Uma linha por bloco e sítio: { bloco, sitio, posicao, d, ruidos } para a medida pedida. null = medida que não existe nos dois lados.
export function diferencas(tomadas, medida, acao = "girar") {
  const r = [];
  for (const [bloco, t] of Map.groupBy(tomadas, (x) => x.bloco)) for (const g of t[0].giros.filter((x) => x.acao === acao && x.posicao >= 0)) {
    const v = (lado) => t.filter((x) => x.lado === lado).map((x) => x.giros.find((y) => y.acao === acao && y.posicao === g.posicao)[medida]), p = v("P"), c = v("C");
    if ([...p, ...c].some((x) => x === null || x === undefined)) return null;
    r.push({ bloco, sitio: g.sitio, posicao: g.posicao, d: (c[0] + c[1] - p[0] - p[1]) / 2, p: (p[0] + p[1]) / 2, c: (c[0] + c[1]) / 2, ruidos: [Math.abs(p[0] - p[1]), Math.abs(c[0] - c[1])] });
  }
  return r;
}
export function decidir(tomadas) {
  const n = new Set(tomadas.map((x) => x.bloco)).size;
  if (n < BLOCOS) return { veredito: "FALTA", texto: `${n} de ${BLOCOS} blocos` };
  const l = diferencas(tomadas, "total"), k = minimo(n), maisQueZero = (v) => v.filter((x) => x > 0).length, teto = (v) => [...v].sort((a, b) => a - b)[k - 1];
  const doSitio = l.filter((x) => x.sitio === SITIO), naPosicao = l.filter((x) => x.posicao === POSICAO), ruido = (v) => med(v.flatMap((x) => x.ruidos));
  const s = doSitio.map((x) => x.d), fora = doSitio.filter((x) => x.posicao !== POSICAO).map((x) => x.d);
  const q = naPosicao.map((x) => x.d - med(l.filter((y) => y.sitio === x.sitio && y.posicao !== POSICAO).map((y) => y.d)));
  const rs = ruido(doSitio), rq = ruido(naPosicao), piora = (v, r) => med(v) > r && maisQueZero(v) >= k;
  const sitio = piora(s, rs) && med(fora) > rs && maisQueZero(fora) >= Math.ceil(0.8 * fora.length), posicao = piora(q, rq);
  const veredito = sitio && posicao ? "OS DOIS" : sitio ? "SEGUE O SÍTIO 1" : posicao ? "SEGUE A POSIÇÃO" : teto(s) < MENOR_PIORA_DO_T1 && teto(q) < MENOR_PIORA_DO_T1 ? "NÃO HÁ PIORA" : "INCONCLUSIVO";
  const f = (x) => (x >= 0 ? "+" : "") + x.toFixed(1);
  return { veredito, texto: `${n} blocos, mínimo ${k}; sítio 1: ${f(med(s))} ms, ${maisQueZero(s)} de ${n} acima de zero, teto ${f(teto(s))}, ruído ${rs.toFixed(1)}; sítio 1 fora da posição 1: ${f(med(fora))}, ${maisQueZero(fora)} de ${fora.length}; posição 1 contra o mesmo sítio fora dela: ${f(med(q))}, ${maisQueZero(q)} de ${n}, teto ${f(teto(q))}, ruído ${rq.toFixed(1)}` };
}
export function ler(pasta) {
  return (existsSync(pasta) ? readdirSync(pasta) : []).filter((a) => /^giro-.*\.jsonl$/.test(a)).sort().flatMap((a) => readFileSync(path.join(pasta, a), "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x))).filter((x) => x.lote === "giro" && !x.ensaio);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const t = ler(path.resolve(process.argv[2] || fileURLToPath(new URL("dados", import.meta.url)))), r = decidir(t), f = (x) => (x >= 0 ? "+" : "") + x.toFixed(1);
  console.log(`${r.veredito}\t${r.texto}`);
  if (t.length) for (const [titulo, chave] of [["Sítio", "sitio"], ["Posição", "posicao"]]) {
    const M = ["total", "reanalisar", "lados", "gc", "gcMaior"];
    console.log(`\n| ${titulo} | ${M.map((m) => m + ": P → C; mediana de d [menor..maior]").join(" | ")} |\n|---|${"---|".repeat(M.length)}`);
    const por = M.map((m) => diferencas(t, m));
    for (let i = 0; i < 4; i++) console.log(`| ${i} | ${por.map((l) => { const v = l && l.filter((x) => x[chave] === i); return v ? `${med(v.map((x) => x.p)).toFixed(1)} → ${med(v.map((x) => x.c)).toFixed(1)}; ${f(med(v.map((x) => x.d)))} [${f(Math.min(...v.map((x) => x.d)))}..${f(Math.max(...v.map((x) => x.d)))}]` : "sem dado"; }).join(" | ")} |`);
  }
  if (t.length) { const c = t.filter((x) => x.lado === "C").flatMap((x) => x.giros).filter((x) => x.acao === "girar" && x.posicao >= 0);
    console.log("\nC, ladosQueFicaram (dentro de lados): " + [0, 1, 2, 3].map((i) => { const v = c.filter((x) => x.sitio === i); return `sítio ${i} ${med(v.map((x) => x.ficaram ?? 0)).toFixed(1)} ms, desistiu em ${v.filter((x) => x.desistiu).length} de ${v.length}`; }).join("; ")); }
}
