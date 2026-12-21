import fs from "node:fs";
const fonte = (r) => { const t = fs.readFileSync(r + "/fisica.js", "utf8"); const m = /function montarGrade\([\s\S]*?\n\}\n/.exec(t); return new Function("CELULA_PADRAO", m[0] + "; return montarGrade;")(120); };
const A = fonte("/tmp/f116-base"), B = fonte("/tmp/gude-f116");
let s = 123456789; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
let diff = 0, n = 0;
for (let t = 0; t < 6000; t++) {
  const nz = 1 + Math.floor(rnd() * 12), zonas = [];
  for (let i = 0; i < nz; i++) { const nv = 1 + Math.floor(rnd() * 6), cx = (rnd() - 0.5) * 40000, cy = (rnd() - 0.5) * 40000, r = rnd() * 900; zonas.push({ poligono: Array.from({ length: nv }, () => [cx + (rnd() - 0.5) * r, cy + (rnd() - 0.5) * r]) }); }
  const folga = [0, 0, 16.5, 25, -3, 0.5][t % 6], C = [120, 120, 120, 15, 240, 37.5][Math.floor(t / 6) % 6];
  const a = A(zonas, folga, C), b = B(zonas, folga, C);
  const ok = a.size === b.size && [...a.keys()].join() === [...b.keys()].join() && [...a].every(([k, v]) => JSON.stringify(v) === JSON.stringify(b.get(k)));
  n++; if (!ok) diff++;
}
console.log(`montarGrade aleatório: ${n - diff}/${n} iguais (chaves, ordem das chaves e listas), folgas 0/16,5/25/−3/0,5 e células 120/15/240/37,5`);
process.exit(diff ? 1 : 0);
