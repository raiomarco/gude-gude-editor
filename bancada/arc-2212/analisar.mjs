// Analisa uma série de medir-1bloco.mjs a partir do dado bruto.
// Uso: node analisar.mjs <serie.jsonl> [--bruto] [--alvo=B]
// Diferença de uma rodada: 100 * (X - média dos A) / média dos A; positivo = X mais LENTO.
// Para o controle, cada A é comparado com a média dos OUTROS A. Permutação: sob a hipótese nula
// o rótulo do alvo pode trocar com o de qualquer A dentro da rodada (20 mil sorteios, semente fixa).
// Cada métrica sai em três recortes, fixados antes de haver dado (22/12/2026, Liderança GUDE):
//   (a) todas as rodadas úteis, sem olhar o portão: é o que a pessoa sente;
//   (b) só rodadas com o portão fechado em todos os quadros medidos de todos os lados; (c) idem, aberto. Servem para explicar.
// O resultado PRINCIPAL é o (a) da média dos 4 quadros da curta, na tudo-caro com portão livre. Menos de 10 rodadas: sem veredito.
import path from "node:path";
import { lerSerie } from "./serie.mjs";
const [arq, ...ops] = process.argv.slice(2);
const { linhas } = lerSerie(arq);
const plano = linhas.find((l) => l.tipo === "plano"), nomes = Object.keys(plano.lados);
const controles = nomes.filter((n) => /^A\d*$/.test(n)), alvos = nomes.filter((n) => !controles.includes(n));
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const f = (x, n = 2) => (x >= 0 ? "+" : "") + x.toFixed(n);

const porChave = new Map();
for (const t of linhas.filter((l) => l.tipo === "tomada")) { const k = `${t.rodada}:${t.tentativa}`; if (!porChave.has(k)) porChave.set(k, {}); porChave.get(k)[t.lado] = t; }
const rodadas = new Map(), validas = new Set(linhas.filter((l) => l.tipo === "rodada").map((l) => `${l.rodada}:${l.tentativa}`));
const antigo = path.basename(arq) === "ensaio.jsonl";   // (o ensaio de 22/12, 06h47, é o único sem registro de validação)
for (const [k, r] of porChave) if ((antigo || validas.has(k)) && Object.keys(r).length === nomes.length) rodadas.set(+k.split(":")[0], r);
console.log(`${arq}\n${plano.caso}, semente ${plano.semente}, portão ${plano.portao || "natural"}: ${rodadas.size} rodadas úteis de ${plano.rodadas}; ${linhas.filter((l) => l.tipo === "descartada").length} tentativas descartadas por carga`);

if (!rodadas.size) { console.log("Nenhuma rodada útil: nada a analisar."); process.exit(0); }

const fatia = (t) => { const q = t.longa.quadros, n = t.longa.aquecimento; return Object.fromEntries(Object.entries(q).map(([c, v]) => [c, v.slice(n)])); };
const natural = (plano.portao || "natural") === "natural";
const classe = (v) => (v.every(Boolean) ? "aberto" : v.some(Boolean) ? "misto" : "fechado");
const daCurta = (t) => classe(t.curta.quadros.portao), daLonga = (t) => classe(fatia(t).portao);
// (dentro da mesma tomada o portão pode fechar no meio: separa os quadros por estado; exige 20 quadros)
const soEstado = (t, e, c = "total") => { const q = fatia(t), v = q[c].filter((_, i) => q.portao[i] === e); return v.length >= 20 ? med(v) : NaN; };
const medidas = {
  "curta: média dos 4 quadros": [(t) => t.curta.msQuadro, daCurta],
  "curta: 1º quadro": [(t) => t.curta.quadros.total[0], daCurta],
  "curta: montagem": [(t) => media(t.curta.quadros.montagem), daCurta],
  "curta: desenho": [(t) => media(t.curta.quadros.desenho), daCurta],
  "curta: imaPara": [(t) => media(t.curta.quadros.ima), daCurta],
  "longa: mediana de 120": [(t) => med(fatia(t).total), daLonga],
  "longa: média de 120": [(t) => media(fatia(t).total), daLonga],
  "longa: montagem (mediana)": [(t) => med(fatia(t).montagem), daLonga],
  "longa: desenho (mediana)": [(t) => med(fatia(t).desenho), daLonga],
  "longa: imaPara (mediana)": [(t) => med(fatia(t).ima), daLonga],
  // (extra: separa os quadros por estado DENTRO da tomada, com pelo menos 20 em cada lado)
  "longa, só os quadros com portão fechado (mediana)": [(t) => soEstado(t, 0), null],
  "longa, só os quadros com portão aberto (mediana)": [(t) => soEstado(t, 1), null],
};
function sorteador(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sinal(contra, n) { let p = 0, c = 1; const k = Math.max(contra, n - contra); for (let i = 0; i <= n; i++) { if (i >= k) p += c; c = (c * (n - i)) / (i + 1); } return Math.min(1, (2 * p) / 2 ** n); }

function resultado(rotulo, usadas, valor, alvo) {
  if (!usadas.length) { console.log(`  ${rotulo}: 0 rodadas`); return; }
  const v = usadas.map((r) => [valor(r[alvo]), ...controles.map((c) => valor(r[c]))]);
  const dif = (linha, i) => { const o = linha.filter((_, j) => j !== i), m = media(o); return (100 * (linha[i] - m)) / m; };
  const d = v.map((l) => dif(l, 0)), ms = v.map((l) => l[0] - media(l.slice(1)));
  const aa = controles.length > 1 ? controles.map((_, i) => v.map((l) => dif(l.slice(1), i))) : [];
  const obs = Math.abs(med(d)), rnd = sorteador(7); let iguais = 0; const N = 20000;
  const todas = v.map((l) => l.map((_, i) => dif(l, i)));
  for (let k = 0; k < N; k++) if (Math.abs(med(todas.map((l) => l[Math.floor(rnd() * l.length)]))) >= obs - 1e-12) iguais++;
  const contra = d.filter((x) => x > 0).length;
  console.log(`  ${rotulo}: ${usadas.length} rodadas | A ${med(v.flatMap((l) => l.slice(1))).toFixed(3)} ms | ${alvo} ${med(v.map((l) => l[0])).toFixed(3)} ms | diferença mediana ${f(med(d))}% (${f(med(ms), 3)} ms) | contra ${contra}/${d.length} | sinal p=${sinal(contra, d.length).toFixed(3)} | permutação p=${((iguais + 1) / (N + 1)).toFixed(4)}`);
  if (aa.length) console.log(`      A/A: medianas ${aa.map((x) => f(med(x))).join(" / ")}% | |ruído| mediano ${med(aa.flat().map(Math.abs)).toFixed(2)}%`);
}
for (const alvo of alvos) for (const [nome, [valor, estado]] of Object.entries(medidas)) {
  const lados = [...controles, alvo], uteis = [...rodadas.values()].filter((r) => lados.every((n) => Number.isFinite(valor(r[n]))));
  const principal = nome === "curta: média dos 4 quadros" && alvo === "B" && natural && plano.caso.startsWith("tudo-caro:");
  console.log(`\n${nome} [${alvo}]${principal ? `  <== PRINCIPAL: o recorte (a)${uteis.length < 10 ? "; menos de 10 rodadas, SEM VEREDITO" : ""}` : ""}`);
  if (!estado) { resultado("rodadas com esses quadros em todos os lados", uteis, valor, alvo); continue; }
  resultado("(a) todas", uteis, valor, alvo);
  for (const [letra, e] of [["b", "fechado"], ["c", "aberto"]]) resultado(`(${letra}) portão ${e}`, uteis.filter((r) => lados.every((n) => estado(r[n]) === e)), valor, alvo);
}
console.log("\nPortão (quadros com encontros abertos / total) e aquecimento, por lado:");
for (const n of nomes) {
  const ts = [...rodadas.values()].map((r) => r[n]);
  const c = ts.flatMap((t) => t.curta.quadros.portao), q2 = ts.flatMap((t) => t.curta.frio.portao), l = ts.flatMap((t) => t.longa.quadros.portao);
  const abertos = ts.flatMap((t) => [...t.curta.frio.msEncontros, ...t.curta.quadros.msEncontros, ...t.longa.quadros.msEncontros]).filter((x) => x > 0);
  console.log(`  ${n}: curta ${c.filter(Boolean).length}/${c.length} (nos 2 de aquecimento, só informação: ${q2.filter(Boolean).length}/${q2.length}), longa ${l.filter(Boolean).length}/${l.length}; msDosEncontros ${abertos.length ? `mediana ${med(abertos).toFixed(2)}, máx ${Math.max(...abertos).toFixed(2)}` : "-"}; aquecimento ${med(ts.map((t) => t.longa.aquecimento))}; não estáveis ${ts.filter((t) => !t.longa.estavel).length}`);
}
// Em quantas rodadas cada lado caiu de cada lado do portão (aberto = conta os encontros em TODOS os quadros da fase)
console.log("\nPortão por tomada (aberto / misto / fechado):");
for (const n of nomes) {
  const ts = [...rodadas.values()].map((r) => r[n]);
  const conta = (g) => ["aberto", "misto", "fechado"].map((c) => ts.filter((t) => classe(g(t)) === c).length).join(" / ");
  console.log(`  ${n}: 4 quadros curtos ${conta((t) => t.curta.quadros.portao)} | 120 longos ${conta((t) => fatia(t).portao)}`);
}
// Taxa do portão: alvo contra os A juntos (teste exato de Fisher, bicaudal)
function fisher(a, b, c, d) {
  const lf = [0]; for (let i = 1; i <= a + b + c + d; i++) lf.push(lf[i - 1] + Math.log(i));
  const n1 = a + b, n2 = c + d, k = a + c, p = (x) => Math.exp(lf[n1] + lf[n2] + lf[k] + lf[n1 + n2 - k] - lf[n1 + n2] - lf[x] - lf[n1 - x] - lf[k - x] - lf[n2 - k + x]);
  const p0 = p(a); let s = 0; for (let x = Math.max(0, k - n2); x <= Math.min(k, n1); x++) if (p(x) <= p0 * (1 + 1e-9)) s += p(x); return Math.min(1, s);
}
if (natural) for (const alvo of alvos) for (const [rot, g] of [["4 curtos, todos abertos", (t) => classe(t.curta.quadros.portao) === "aberto"], ["120 longos, algum aberto", (t) => classe(fatia(t).portao) !== "fechado"], ["120 longos, todos abertos", (t) => classe(fatia(t).portao) === "aberto"]]) {
  const conta = (ns) => { const v = [...rodadas.values()].flatMap((r) => ns.map((n) => g(r[n]))); return [v.filter(Boolean).length, v.length]; };
  const [a, na] = conta([alvo]), [c, nc] = conta(controles);
  console.log(`  ${rot}: ${alvo} ${a}/${na} (${((100 * a) / na).toFixed(0)}%) x A ${c}/${nc} (${((100 * c) / nc).toFixed(0)}%), Fisher p=${fisher(a, na - a, c, nc - c).toFixed(4)}`);
}
const custo = [...rodadas.values()].flatMap((r) => controles.map((c) => soEstado(r[c], 1) - soEstado(r[c], 0))).filter(Number.isFinite);
if (custo.length) console.log(`  Portão aberto - fechado, dentro da mesma tomada da v2.97: mediana ${f(med(custo))} ms em ${custo.length} tomadas (o aberto vem sempre antes, então inclui o JIT)`);
// Pareado sem exigir os quatro lados iguais: alvo contra os A da MESMA rodada que têm o mesmo portão, por estado
for (const alvo of alvos) for (const [rot, valor, g] of [["curta", (t) => t.curta.msQuadro, daCurta], ["longa", (t) => med(fatia(t).total), daLonga]]) for (const e of ["fechado", "aberto"]) {
  const d = [];
  for (const r of rodadas.values()) { const c = g(r[alvo]) === e ? controles.filter((n) => g(r[n]) === e).map((n) => valor(r[n])) : []; if (c.length) d.push((100 * (valor(r[alvo]) - media(c))) / media(c)); }
  console.log(`  ${rot} [${alvo}] contra os A de mesmo portão, ${e}: ${d.length} rodadas${d.length ? `, mediana ${f(med(d))}%, contra ${d.filter((x) => x > 0).length}/${d.length}` : ""}`);
}
const posicoes = nomes.map((_, i) => [...rodadas.values()].flatMap((r) => { const m = media(controles.map((c) => med(fatia(r[c]).total))); return controles.filter((c) => r[c].posicao === i + 1).map((c) => (100 * (med(fatia(r[c]).total) - m)) / m); }));
console.log(`Efeito de posição nos A (longa, % da média dos A): ${posicoes.map((p, i) => `${i + 1}ª ${p.length ? f(med(p)) : "-"}`).join(", ")}`);
if (ops.includes("--bruto")) for (const [n, r] of [...rodadas].sort((a, b) => a[0] - b[0])) console.log(`${String(n).padStart(2)} ${Object.values(r).sort((a, b) => a.posicao - b.posicao).map((t) => `${t.lado}: ${t.curta.msQuadro.toFixed(1)}/${med(fatia(t).total).toFixed(2)}`).join("  ")}  CPU ${Object.values(r).map((t) => Math.round(t.cpuTotalPct)).join(",")}`);
