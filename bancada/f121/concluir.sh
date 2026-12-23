#!/usr/bin/bash
# Só prossegue com a matriz completa e os dois navegadores liberados.
set -euo pipefail
t=$1 a=$2
cd "$a"
while [[ $(find dados/imagem -maxdepth 1 -name '*.jsonl.gz' | wc -l) -ne 48 ]] ||
      grep -qE '^gude[[:space:]]gude-f121-(rtx|software|imagem)-' ~/liderancas/carga.tsv; do
  sleep 30
done
[[ $(git branch --show-current) == aud/f121 ]]
for etapa in controles fechar; do
  echo "$(date -Is) $etapa"
  cd "$t"
  bash "$a/carga.sh" "$etapa" bash "$a/$etapa.sh" "$t" "$a"
  cd "$a"
  if [[ $etapa == controles ]]; then
    git add -- dados/imagem/repinturas
  else
    git add -- dados
  fi
  if ! git diff --cached --quiet; then git commit -qm "F121 · Registra $etapa e conferência da matriz" -- dados; fi
done
echo "$(date -Is) Fim"
