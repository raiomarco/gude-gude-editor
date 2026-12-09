#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
modo=$1
rapier=rapier2d-compat-0.14.0.es.js

git worktree add --detach "$p/arvore-v29" a174470
cp "$p/$modo/fisica.js" "$p/arvore-v29/fisica.js"
git -C "$p/arvore-v29" add fisica.js
git -C "$p/arvore-v29" diff --cached --check
git -C "$p/arvore-v29" commit -m 'Reaproveita as leituras de velocidade da física'

git worktree add --detach "$p/arvore-otimizada" fbe8957
node "$p/roteiros/portar.mjs" "$p/arvore-otimizada" "$modo"
git show "a174470:$rapier" > "$p/arvore-otimizada/$rapier"
git -C "$p/arvore-otimizada" add fisica.js "$rapier"
git -C "$p/arvore-otimizada" diff --cached --check
git -C "$p/arvore-otimizada" commit -m 'Reaproveita as leituras de velocidade com o Rapier original'

git worktree add --detach "$p/arvore-paginas" 6f3d86e
git -C "$p/arvore-otimizada" diff --binary fbe8957 HEAD > "$p/evidencias/corte-otimizada.patch"
git -C "$p/arvore-paginas" apply -3 --directory=otimizado "$p/evidencias/corte-otimizada.patch"
git -C "$p/arvore-paginas" diff --cached --check
git -C "$p/arvore-paginas" commit -m 'Aplica as leituras reaproveitadas à página otimizada'

v29=$(git -C "$p/arvore-v29" rev-parse HEAD)
otimizada=$(git -C "$p/arvore-otimizada" rev-parse HEAD)
pagina=$(git -C "$p/arvore-paginas" rev-parse HEAD)
for arq in fisica.js "$rapier"; do
  cmp "$p/arvore-otimizada/$arq" "$p/arvore-paginas/otimizado/$arq"
done
for caminho in arvore-v29 arvore-otimizada arvore-paginas/otimizado; do
  cmp "$p/base/$rapier" "$p/$caminho/$rapier"
  node --check "$p/$caminho/fisica.js"
done
{
  git diff --numstat a174470 "$v29"
  git diff --numstat fbe8957 "$otimizada"
  git diff --numstat 6f3d86e "$pagina"
} > "$p/evidencias/linhas-alteradas.tsv"
for dupla in "a174470:$v29" "fbe8957:$otimizada" "6f3d86e:$pagina"; do
  git diff --numstat "${dupla%:*}" "${dupla#*:}" | awk '{n+=$1+$2} END {exit n>120}'
done
printf '%s\t%s\t%s\n' "$v29" "$otimizada" "$pagina" > "$p/evidencias/revisoes.tsv"
