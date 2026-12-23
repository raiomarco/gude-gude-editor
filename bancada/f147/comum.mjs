// F147: comparação valor a valor, congelamento e sorteio com semente.
export function sorteador(semente, texto = "") {
  let s = (Number(semente) * 2654435761 + [...texto].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 11)) >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { r, ate: (n) => Math.floor(r() * n), um: (l) => l[Math.floor(r() * l.length)] };
}
// Object.is em cada valor, mesmas chaves na mesma ordem. Devolve null (igual) ou onde mudou.
export const conta = { valores: 0 };
export function diferenca(a, b, cam = "") {
  if (a === null || typeof a !== "object") { conta.valores++; return Object.is(a, b) ? null : [cam, String(a).slice(0, 80), String(b).slice(0, 80)]; }
  if (b === null || typeof b !== "object" || a.constructor !== b.constructor) return [cam, "tipo diferente"];
  if (Array.isArray(a)) { if (a.length !== b.length) return [cam + ".length", a.length, b.length]; for (let i = 0; i < a.length; i++) { const d = diferenca(a[i], b[i], `${cam}[${i}]`); if (d) return d; } return null; }
  if (a instanceof Set || a instanceof Map) return diferenca([...a], [...b], cam + "(conjunto)");
  const ka = Object.keys(a), kb = Object.keys(b); if (ka.join() !== kb.join()) return [cam, "chaves: " + ka.join(), kb.join()];
  for (const k of ka) { const d = diferenca(a[k], b[k], `${cam}.${k}`); if (d) return d; }
  return null;
}
// Congela em profundidade. Quem escrever lança TypeError (os módulos são estritos); Set e Map ganham escrita que lança.
const vistos = new WeakSet(), negar = () => { throw new TypeError("escrita num conjunto congelado"); };
export function congelar(v) {
  if (v === null || typeof v !== "object" || vistos.has(v)) return;
  vistos.add(v);
  if (v instanceof Set || v instanceof Map) { for (const x of v.values()) congelar(x); for (const m of ["add", "set", "delete", "clear"]) if (m in v) Object.defineProperty(v, m, { value: negar }); }
  Object.freeze(v); for (const x of Object.values(v)) congelar(x);
}
