// As rodadas de cada conta (a ordem das versões gira de rodada em rodada).
const VERSOES = ["P", "N", "S", "C"];
const giro = (l, k) => { const r = [...l.slice(k % l.length), ...l.slice(0, k % l.length)]; return k % 8 < 4 ? r : r.toReversed(); };
export const listas = {
  memoria: () => [1, 2, 3].flatMap((r) => [["tudo-caro", "real"], ["cima4", "real"], ["cima4", "forcado"]].flatMap(([p, m]) => giro(["V", "A", "B", "D"], r).map((l) => ["--expose-gc", "memoria.mjs", l, p, m, r]))),
  soltar: () => ["B", "D"].flatMap((l) => [1, 2, 3].map((r) => ["--expose-gc", "memoria.mjs", l, "tudo-caro", "soltar", r])),
  // 30 pares P/C na ordem de sítios do navegador (20 deles com N e S no meio); mais 12 pares com os sítios trocados
  girar: () => [...Array.from({ length: 20 }, (_, r) => giro(VERSOES, r).map((l) => ["girar.mjs", l, "0123", r])).flat(),
    ...Array.from({ length: 10 }, (_, r) => (r % 2 ? ["P", "C"] : ["C", "P"]).map((l) => ["girar.mjs", l, "0123", 20 + r])).flat(),
    ...Array.from({ length: 12 }, (_, r) => (r % 2 ? ["P", "C"] : ["C", "P"]).map((l) => ["girar.mjs", l, r % 4 < 2 ? "1032" : "3210", r])).flat()],
  geometria: () => [["geometria.mjs", "acervo"], ...[0, 1, 2, 3].map((k) => ["geometria.mjs", "sorteadas", k])],
};
