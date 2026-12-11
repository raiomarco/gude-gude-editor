#!/usr/bin/env bash
set -euo pipefail
raiz=/tmp/gude-r6a-trabalho
mkdir -p "$raiz"
extrair() {
  mkdir -p "$raiz/$1"
  git archive "$2" | tar -x -C "$raiz/$1"
  printf '{"type":"module"}\n' > "$raiz/$1/package.json"
}
extrair A b340a53
extrair A2 b340a53
for nome in leituras-rapier grade-fina preparar-pista desenho-cache worker-testar-a4 checkpoint-grades avisos-indice-2 testar-ciclo-2 portais codificar; do
  if saida=$(git merge-tree --write-tree b340a53 "origin/v29/$nome"); then estado=limpo; else estado=conflito; fi
  arvore=${saida%%$'\n'*}
  printf '%s\t%s\t%s\n' "$nome" "$arvore" "$estado"
  extrair "$nome" "$arvore"
done
for nome in f86-ponte-v29 f88-fisica-leituras-v29; do
  if saida=$(git merge-tree --write-tree b340a53 "origin/spike/$nome"); then estado=limpo; else estado=conflito; fi
  arvore=${saida%%$'\n'*}
  printf '%s\t%s\t%s\n' "$nome" "$arvore" "$estado"
  extrair "$nome" "$arvore"
done
if saida=$(git merge-tree --write-tree b340a53 ad3970f); then estado=limpo; else estado=conflito; fi
arvore=${saida%%$'\n'*}
printf 'otimizada\t%s\t%s\n' "$arvore" "$estado"
extrair otimizada "$arvore"
extrair otimizada-v29 ad3970f
extrair v29 a174470
extrair f87-bundle b340a53
cp "$raiz/f86-ponte-v29/rapier2d-compat-0.14.0.es.js" "$raiz/f87-bundle/rapier2d-compat-0.14.0.es.js"
