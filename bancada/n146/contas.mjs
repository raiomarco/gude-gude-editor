// N146: as contas e a regra de decisão, separadas para poderem ser conferidas sem Chrome (conferir.mjs).
export const med = (l) => { const s = l.filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
export const p95 = (l) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * 0.95)] : null; };
export const ordem = (rodada) => (rodada % 2 ? ["V", "C", "C", "V"] : ["C", "V", "V", "C"]);
// Rodada completa = 4 tomadas da MESMA tentativa, todas válidas. A que parou no meio não conta e é refeita.
export function rodadas(linhas) {
  const t = new Map(); for (const r of linhas) { const k = `${r.celula}|${r.rodada}|${r.tentativa}`; (t.get(k) || t.set(k, []).get(k)).push(r); }
  const boas = new Map(); for (const l of t.values()) if (l.length === 4 && l.every((r) => r.valida)) boas.set(`${l[0].celula}|${l[0].rodada}`, l);
  return boas;
}
// O instrumento vê o que cada versão deve fazer? F146: V monta 2 vezes por movimento, C 1 (o Canhão, entre 1 e 2). F147: V monta sempre; C só ao girar.
export function montagensErradas(frente, lado, cru) {
  const certo = frente === "F146" ? (k, c) => (lado === "V" ? c.montagensPorMovimento === 2 : k === "canhao" ? c.montagensPorMovimento >= 1 && c.montagensPorMovimento <= 2 : c.montagensPorMovimento === 1)
    : (k, c) => c.montagens.every((n) => n === (lado === "V" || k === "girar" ? 1 : 0));
  return Object.entries(cru).filter(([k, c]) => !certo(k, c)).map(([k]) => k);
}
// Só estas podem dar ganho; as outras só podem dar piora.
export const PRINCIPAIS = [/evento \(ms\)$/, /até o quadro \(ms\)$/, /setas, quente \(ms\)$/];   // (a última é a da F145, só no f145-arc.mjs)
export function resumir(linhas, esperadas = 8) {
  const celulas = new Map(); for (const [k, l] of rodadas(linhas)) { const c = k.split("|")[0]; (celulas.get(c) || celulas.set(c, []).get(c)).push(l); }
  const saida = [];
  for (const [celula, rs] of celulas) for (const metrica of Object.keys(rs[0][0].res)) {
    const por = rs.map((l) => { const de = (lado) => l.filter((r) => r.lado === lado).map((r) => r.res[metrica]), v = de("V"), c = de("C"); return { v: (v[0] + v[1]) / 2, c: (c[0] + c[1]) / 2, ruido: Math.abs(v[0] - v[1]), regime: new Set(l.map((r) => r.regime?.[metrica.split(":")[0]] ?? "")).size > 1 }; });
    const ruido = med(por.map((p) => p.ruido)), dif = por.map((p) => p.v - p.c), n = por.length, principal = PRINCIPAIS.some((x) => x.test(metrica));
    const acima = por.filter((p) => !p.regime && p.v - p.c > Math.max(ruido, p.ruido)).length, regime = por.filter((p) => p.regime).length, piora = -med(dif) > ruido;
    const ganho = principal && n >= esperadas && acima >= Math.ceil((7 / 8) * n);   // (rodada com encontros diferentes entre os lados não conta a favor)
    saida.push({ celula, metrica, n, base: med(por.map((p) => p.v)), candidata: med(por.map((p) => p.c)), diferenca: med(dif), ruido, favoraveis: dif.filter((d) => d > 0).length, acima, regime, veredito: piora ? "PIORA" : n < esperadas ? "incompleta" : ganho ? "GANHO" : "sem ganho" });
  }
  return saida;
}
