import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const raiz = process.argv[2];
const arquivo = path.join(raiz, "f79-variantes", "medir.mjs");
const ler = (rev, arq) => execFileSync("git", ["show", rev + ":" + arq], { encoding: "utf8" });
const trocar = (s, a, b) => {
  assert(s.includes(a), "Marcador ausente: " + a);
  return s.replace(a, b);
};
const original = ler("fbe8957", "fisica.js");
let leitura = ler("b47d3df", "fisica.js");
const giroOriginal = original.split("\n").find(l => l.includes("r.corpo.setNextKinematicRotation(r.angulo)"));
assert(giroOriginal);
const giros = leitura.slice(leitura.indexOf("  const giros = sim.girosDoPasso"), leitura.indexOf("  if (sim.portas.length) moverPortas(sim);"));
assert(giros.includes("corpos.girarEmLote(giros, n);"));
leitura = trocar(leitura, giros, giroOriginal + "\n");
leitura = trocar(leitura, '    const minimo = a.forcaDoMinimo > 0 && d.zona.minimo !== false && sim.largou;\n    b.corpo.impulsoEm(d.ux * k + ex, d.uy * k + ey, minimo ? leitura : null);',
  '    b.corpo.applyImpulse({ x: d.ux * k + ex, y: d.uy * k + ey }, true);');
leitura = trocar(leitura, '    if (minimo) {\n      const noSentido = leitura.x * d.ux + leitura.y * d.uy;',
  '    if (a.forcaDoMinimo > 0 && d.zona.minimo !== false && sim.largou) {\n      const v = velocidadeEm(b.corpo, leitura), noSentido = v.x * d.ux + v.y * d.uy;');
leitura = trocar(leitura, '        b.corpo.impulsoEm(ux * k, uy * k, null);', '        b.corpo.applyImpulse({ x: ux * k, y: uy * k }, true);');
fs.writeFileSync(path.join(raiz, "fisica-leituras.js"), leitura);
let s = fs.readFileSync(arquivo, "utf8");
s = trocar(s, "const copias = { base, aa: base, candidata, v29 };",
  "const copias = { base, aa: base, candidata, v29, leituras: candidata, motor: base };");
s = trocar(s, "        corpo = ler(copias[id], arquivo);", `        corpo = id === "leituras" && arquivo === "fisica.js"
          ? readFileSync(join(process.env.F87_TMP, "fisica-leituras.js"))
          : ler(id === "motor" && arquivo === "rapier2d-compat-0.14.0.es.js" ? candidata : copias[id], arquivo);`);
s = trocar(s, 'const ordem = par % 2 ? ["base", "candidata", "aa"] : ["aa", "candidata", "base"];',
  'const ordem = par % 2 ? ["base", "candidata", "leituras", "motor", "aa"] : ["aa", "motor", "leituras", "candidata", "base"];');
fs.writeFileSync(arquivo, s);
