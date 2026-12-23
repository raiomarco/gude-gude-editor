# refaz as árvores C, I, E e TC a partir da C (rodar dentro de arvores/)
set -e
for d in I E TC; do cp C/blocos.js $d/blocos.js; done
sed -i 's|^  const grade = new Map(), faltam.*$|&\n  if (globalThis.contarLados) globalThis.contarLados(prontos);|' I/blocos.js E/blocos.js
sed -i 's|    if (lados\[i\] === undefined .. x < c.x1 - m .*continue;|    if (true) continue;|' E/blocos.js
sed -i 's|pista.ladoDasParedes = lados ? \(ladosDasParedes(.*)\) : null;|{ const t = performance.now(); pista.ladoDasParedes = lados ? \1 : null; globalThis.msLados = performance.now() - t; }|' TC/blocos.js
for x in "C I" "I E" "C TC"; do diff ${x% *}/blocos.js ${x#* }/blocos.js || true; done
