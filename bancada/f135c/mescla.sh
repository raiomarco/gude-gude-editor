#!/bin/bash
set -eu
produto=${1:-v297/lados-ociosos}
destino=$2
mkdir -p "$destino"
extrair() {
  mkdir -p "$destino/$1"
  git archive "$2" | tar -xC "$destino/$1"
}
extrair A "$(git merge-tree --write-tree origin/pr/reuso-editor origin/pr/lados-faixas)"
extrair B "$produto"
extrair V d0b95eca
extrair VW "$(git merge-tree --write-tree d0b95eca origin/pr/worker-testar)"
todos=$(git rev-parse "$produto")
for nome in codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor worker-testar lados-faixas batalha-vetor canhao-indice grade-laco setas-caixa cores-canhao passo-js gosma miniatura-cache choques-cache; do
  ref=origin/pr/$nome
  arvore=$(git merge-tree --write-tree "$produto" "$ref") || { echo "$arvore"; exit 1; }
  echo "$nome $(git rev-parse "$ref") $arvore"
  case $nome in
    worker-testar) extrair BW "$arvore";;
    lados-faixas) extrair BF "$arvore";;
  esac
  junto=$(git merge-tree --write-tree "$todos" "$ref") || { echo "$junto"; exit 1; }
  todos=$(git commit-tree "$junto" -p "$todos" -p "$ref" -m "Mescla de prova $nome")
done
echo "todos $junto"
extrair todos "$junto"
