// Analisa uma série de medir-1bloco.mjs a partir do dado bruto.
// Uso: node analisar.mjs <serie.jsonl> [--bruto] [--alvo=B]
// Diferença de uma rodada: 100 * (X - média dos A) / média dos A; positivo = X mais LENTO.
// Para o controle, cada A é comparado com a média dos OUTROS A. Permutação: sob a hipótese nula
// o rótulo do alvo pode trocar com o de qualquer A dentro da rodada (20 mil sorteios, semente fixa).
import { readFileSync } from "node:fs";
const [arq, ...ops] = process.argv.slice(2);
const linhas = readFileSync(arq, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const plano = linhas.find((l) => l.tipo === "plano"), nomes = Object.keys(plano.lados);
const controles = nomes.filter((n) => /^A\d*$/.test(n)), alvos = nomes.filter((n) => !controles.includes(n));
const med = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const f = (x, n = 2) => (x >= 0 ? "+" : "") + x.toFixed(n);

const porChave = new Map();
for (const t of linhas.filter((l) => l.tipo === "tomada")) { const k = `${t.rodada}:${t.tentativa}`; if (!porChave.has(k)) porChave.set(k, {}); porChave.get(k)[t.lado] = t; }
const rodadas = new Map(), validas = new Set(linhas.filter((l) => l.tipo === "rodada").map((l) => `${l.rodada}:${l.tentativa}`));
const antigo = !linhas.some((l) => l.tipo === "rodada" || l.tipo === "descartada");   // (ensaio de 06h47, sem validação)
for (const [k, r] of porChave) if ((antigo || validas.has(k)) && Object.keys(r).length === nomes.length) rodadas.set(+k.split(":")[0], r);
console.log(`${arq}\n${plano.caso}, semente ${plano.semente}, portão ${plano.portao || "natural"}: ${rodadas.size} rodadas úteis de ${plano.rodadas}; ${linhas.filter((l) => l.tipo === "descartada").length} tentativas descartadas por carga`);

const fatia = (t) => { const q = t.longa.quadros, n = t.longa.aquecimento; return Object.fromEntries(Object.entries(q).map(([c, v]) => [c, v.slice(n)])); };
const natural = (plano.portao || "natural") === "natural";
const portaoLonga = (t) => (natural ? fatia(t).portao.join("") : ""), portaoCurta = (t) => !natural ? "" : [...t.curta.frio.portao, ...t.curta.quadros.portao].join("");
// (dentro da mesma tomada o portão pode fechar no meio: separa os quadros por estado; exige 20 quadros)
const soEstado = (t, e, c = "total") => { const q = fatia(t), v = q[c].filter((_, i) => q.portao[i] === e); return v.length >= 20 ? med(v) : NaN; };
const medidas = {
  ...(natural ? { "longa: mediana só com portão FECHADO": [(t) => soEstado(t, 0), () => ""],
  "longa: mediana só com portão ABERTO": [(t) => soEstado(t, 1), () => ""] } : {}),
  "curta: média dos 4 quadros": [(t) => t.curta.msQuadro, portaoCurta],
  "curta: 1º quadro": [(t) => t.curta.quadros.total[0], portaoCurta],
  "curta: montagem": [(t) => media(t.curta.quadros.montagem), portaoCurta],
  "curta: desenho": [(t) => media(t.curta.quadros.desenho), portaoCurta],
  "curta: imaPara": [(t) => media(t.curta.quadros.ima), portaoCurta],
  "longa: mediana de 120": [(t) => med(fatia(t).total), portaoLonga],
  "longa: média de 120": [(t) => media(fatia(t).total), portaoLonga],
  "longa: montagem (mediana)": [(t) => med(fatia(t).montagem), portaoLonga],
  "longa: desenho (mediana)": [(t) => med(fatia(t).desenho), portaoLonga],
  "longa: imaPara (mediana)": [(t) => med(fatia(t).ima), portaoLonga],
};
function sorteador(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sinal(contra, n) { let p = 0, c = 1; const k = Math.max(contra, n - contra); for (let i = 0; i <= n; i++) { if (i >= k) p += c; c = (c * (n - i)) / (i + 1); } return Math.min(1, (2 * p) / 2 ** n); }

for (const alvo of alvos) for (const [nome, [valor, portao]] of Object.entries(medidas)) {
  const usadas = [...rodadas.values()].filter((r) => new Set([...controles, alvo].map((n) => portao(r[n]))).size === 1 && [...controles, alvo].every((n) => Number.isFinite(valor(r[n]))));
  if (!usadas.length) { console.log(`\n${nome} [${alvo}]: nenhuma rodada comparável`); continue; }
  const v = usadas.map((r) => [valor(r[alvo]), ...controles.map((c) => valor(r[c]))]);
  const dif = (linha, i) => { const o = linha.filter((_, j) => j !== i), m = media(o); return (100 * (linha[i] - m)) / m; };
  const d = v.map((l) => dif(l, 0)), ms = v.map((l) => l[0] - media(l.slice(1)));
  const aa = controles.map((_, i) => v.map((l) => dif(l.slice(1), i)));
  const obs = Math.abs(med(d)), rnd = sorteador(7); let iguais = 0; const N = 20000;
  const todas = v.map((l) => l.map((_, i) => dif(l, i)));
  for (let k = 0; k < N; k++) if (Math.abs(med(todas.map((l) => l[Math.floor(rnd() * l.length)]))) >= obs - 1e-12) iguais++;
  const contra = d.filter((x) => x > 0).length;
  console.log(`\n${nome} [${alvo}]  (${usadas.length} rodadas; ${rodadas.size - usadas.length} fora: portão diferente ou sem quadros nesse estado)`);
  console.log(`  A ${med(v.flatMap((l) => l.slice(1))).toFixed(3)} ms | ${alvo} ${med(v.map((l) => l[0])).toFixed(3)} ms | diferença mediana ${f(med(d))}% (${f(med(ms), 3)} ms) | contra ${contra}/${d.length} | sinal p=${sinal(contra, d.length).toFixed(3)} | permutação p=${((iguais + 1) / (N + 1)).toFixed(4)}`);
  console.log(`  A/A: medianas ${aa.map((x) => f(med(x))).join(" / ")}% | |ruído| mediano ${med(aa.flat().map(Math.abs)).toFixed(2)}%`);
}
console.log("\nPortão (quadros com encontros abertos / total) e aquecimento, por lado:");
for (const n of nomes) {
  const ts = [...rodadas.values()].map((r) => r[n]);
  const c = ts.flatMap((t) => [...t.curta.frio.portao, ...t.curta.quadros.portao]), l = ts.flatMap((t) => t.longa.quadros.portao);
  const abertos = ts.flatMap((t) => [...t.curta.frio.msEncontros, ...t.curta.quadros.msEncontros, ...t.longa.quadros.msEncontros]).filter((x) => x > 0);
  console.log(`  ${n}: curta ${c.filter(Boolean).length}/${c.length}, longa ${l.filter(Boolean).length}/${l.length}; msDosEncontros ${abertos.length ? `mediana ${med(abertos).toFixed(2)}, máx ${Math.max(...abertos).toFixed(2)}` : "-"}; aquecimento ${med(ts.map((t) => t.longa.aquecimento))}; não estáveis ${ts.filter((t) => !t.longa.estavel).length}`);
}
// Em quantas rodadas cada lado caiu de cada lado do portão (aberto = conta os encontros em TODOS os quadros da fase)
const classe = (v) => (v.every(Boolean) ? "aberto" : v.some(Boolean) ? "misto" : "fechado");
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
// Pareado sem exigir os quatro lados iguais: alvo contra os A da MESMA rodada que têm o mesmo portão
for (const alvo of alvos) for (const [rot, valor, g] of [["curta", (t) => t.curta.msQuadro, (t) => classe(t.curta.quadros.portao)], ["longa", (t) => med(fatia(t).total), (t) => classe(fatia(t).portao)]]) {
  const d = [];
  for (const r of rodadas.values()) { const c = controles.filter((n) => g(r[n]) === g(r[alvo])).map((n) => valor(r[n])); if (c.length && g(r[alvo]) !== "misto") d.push((100 * (valor(r[alvo]) - media(c))) / media(c)); }
  if (d.length) console.log(`  ${rot} [${alvo}] contra os A de mesmo portão: ${d.length} rodadas, mediana ${f(med(d))}%, contra ${d.filter((x) => x > 0).length}`);
}
const posicoes = nomes.map((_, i) => [...rodadas.values()].flatMap((r) => { const m = media(controles.map((c) => med(fatia(r[c]).total))); return controles.filter((c) => r[c].posicao === i + 1).map((c) => (100 * (med(fatia(r[c]).total) - m)) / m); }));
console.log(`Efeito de posição nos A (longa, % da média dos A): ${posicoes.map((p, i) => `${i + 1}ª ${p.length ? f(med(p)) : "-"}`).join(", ")}`);
if (ops.includes("--bruto")) for (const [n, r] of [...rodadas].sort((a, b) => a[0] - b[0])) console.log(`${String(n).padStart(2)} ${Object.values(r).sort((a, b) => a.posicao - b.posicao).map((t) => `${t.lado}: ${t.curta.msQuadro.toFixed(1)}/${med(fatia(t).total).toFixed(2)}`).join("  ")}  CPU ${Object.values(r).map((t) => Math.round(t.cpuTotalPct)).join(",")}`);
