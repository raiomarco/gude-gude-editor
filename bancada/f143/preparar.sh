#!/bin/bash
# preparar.sh: monta /tmp/gude-f143 a partir do clone (rodar de dentro dele, com `git fetch origin` feito).
# Escrito depois das provas, para outra máquina continuar: ainda não foi executado.
set -euo pipefail
T=/tmp/gude-f143; mkdir -p $T/{ref,base,pr,final,modo,casos,saida,saida-c}
git archive origin/bancada-2.97 | tar x -C $T/ref
git archive d0b95eca | tar x -C $T/base; git archive 48c5c539 | tar x -C $T/pr; git archive 3d067854 | tar x -C $T/final
git archive origin/aud/f143 bancada/f143 | tar x -C $T
F=$T/bancada/f143; cp $F/*.mjs $F/*.sh $F/pistas.txt $T/
(cd $T/ref && patch -p1 < $F/bancada-2.97.patch)
cp $T/final/*.js $T/modo/; mv $T/modo/fisica.js $T/modo/real.js; cp $F/modo/fisica.js $T/modo/
grep -v 'sim.completarCelulas?.();   // (a queda' $T/modo/real.js > $T/modo/real-nunca.js   # nem a queda completa a grade
cp -R $T/modo $T/modo-final
for m in zona piso; do cp -R $T/modo $T/mut-$m; done
node --input-type=module - $T <<'JS'
import { readFileSync as ler, writeFileSync as gravar, readdirSync } from "node:fs";
const T = process.argv[2], alvo = "valores[base + deslocamento + i - i0] = ((achada + 1) << 1) | temPiso;";
const muta = { zona: alvo + " if (achada > 0 && (i * 31 + j) % 97 === 0) valores[base + deslocamento + i - i0] -= 2;", piso: alvo.replace("| temPiso", "| (temPiso || (piso ? 1 : 0))") };
for (const [m, novo] of Object.entries(muta)) { const p = `${T}/mut-${m}/real.js`, s = ler(p, "utf8"); if (s.split(alvo).length !== 2) throw new Error(m); gravar(p, s.replace(alvo, novo)); }
for (const f of readdirSync(T + "/ref/bancada").filter((f) => /^referencia-d0b95ec.*\.json$/.test(f))) {
  const r = JSON.parse(ler(`${T}/ref/bancada/${f}`));
  const partes = Array.isArray(r.casos) ? r.casos.map((c) => ({ ...r, casos: [c] })) : r.pistas.flatMap((p) => r.bolinhas.map((b) => ({ ...r, pistas: [p], bolinhas: [b] })));
  partes.forEach((q, i) => gravar(`${T}/casos/${f.replace(".json", "")}-${String(i).padStart(2, "0")}.json`, JSON.stringify(q)));
}
JS
cp -R $T/final $T/mut-zona-c; cp $T/mut-zona/real.js $T/mut-zona-c/fisica.js
