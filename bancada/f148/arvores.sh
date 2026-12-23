#!/bin/bash
# F148: extrai as árvores das provas. uso, na raiz do clone: bash bancada/f148/arvores.sh <pasta> [prefixo-das-novas]
# v297 = v2.97; pr-<nome> = o PR como está; <nome> = com o commit da F148; mem-* = as mesclas da medida de memória; juncao = os 19 que entram em sequência.
set -eu
P=$1; NOVAS=${2:-origin/aud/f148-}
G=$(git rev-parse --path-format=absolute --git-common-dir); T=$(mktemp -d); trap 'rm -r "$T"' EXIT
export GIT_ALTERNATE_OBJECT_DIRECTORIES="$G/objects" GIT_OBJECT_DIRECTORY="$T"   # (as mesclas não ficam no repositório)
tirar() { mkdir -p "$P/$2"; git archive "$1" | tar -x -C "$P/$2"; }
SEIS="choques-cache reuso-editor desenho-cache miniatura-cache montagem-editor preparar-pista"
juntar() { local c; c=$(git rev-parse d0b95eca); for r in "$@"; do c=$(git commit-tree "$(git merge-tree --write-tree "$c" "$r")" -p "$c" -p "$r" -m x); done; echo "$c"; }
tirar d0b95eca v297
for b in $SEIS; do tirar "origin/pr/$b" "pr-$b"; tirar "$NOVAS$b" "$b"; done
tirar "$NOVAS"preparar-pista mem-preparar
c=$(juntar "$NOVAS"preparar-pista "$NOVAS"reuso-editor); tirar "$c" mem-preparar-reuso
c=$(juntar "$NOVAS"preparar-pista "$NOVAS"reuso-editor origin/pr/grade-fina); tirar "$c" mem-preparar-reuso-fina
c=$(juntar origin/pr/batalha-vetor origin/pr/grade-fina "$NOVAS"preparar-pista origin/pr/grade-laco "$NOVAS"miniatura-cache origin/pr/gosma origin/pr/setas-caixa "$NOVAS"reuso-editor origin/pr/lados-faixas "$NOVAS"montagem-editor origin/pr/arrasto-reuso origin/pr/ima-grade origin/pr/quadro-recorte "$NOVAS"choques-cache origin/pr/canhao-indice origin/pr/cores-canhao "$NOVAS"desenho-cache origin/pr/codificar origin/pr/checkpoint-lugares); tirar "$c" juncao
ls "$P"
