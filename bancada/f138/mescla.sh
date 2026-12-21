#!/bin/bash
set -eu
produto=${1:-v297/quadro-recorte}
ramos=(codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor worker-testar lados-faixas batalha-vetor canhao-indice grade-laco setas-caixa cores-canhao passo-js gosma miniatura-cache)
todos=$(git rev-parse "$produto")
for nome in "${ramos[@]}"; do
  ref="origin/pr/$nome"
  arvore=$(git merge-tree --write-tree "$produto" "$ref") || { echo "CONFLITO 1a1 $nome"; echo "$arvore"; exit 1; }
  junto=$(git merge-tree --write-tree "$todos" "$ref") || { echo "CONFLITO junto $nome"; echo "$junto"; exit 1; }
  todos=$(git commit-tree "$junto" -p "$todos" -p "$ref" -m "Mescla de prova $nome")
  echo "OK $nome $(git rev-parse --short "$ref") -> 1a1=$arvore junto=$junto"
done
echo "todos=$todos"
