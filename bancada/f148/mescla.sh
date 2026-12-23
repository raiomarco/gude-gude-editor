#!/bin/bash
# F148: conflitos de mescla antes (pr/*) e depois (f148) dos commits, par a par, e a sequência dos 20 na ordem do R23.
# uso, na raiz de um clone com origin/pr/* e origin/aud/f148-*:  bash bancada/f148/mescla.sh [prefixo-das-novas]
# Só grava objetos numa pasta temporária: não mexe na árvore nem nas branches.
set -u
NOVAS=${1:-origin/aud/f148-}
SEIS="choques-cache reuso-editor desenho-cache miniatura-cache montagem-editor preparar-pista"
TODOS="arrasto-reuso batalha-vetor canhao-indice checkpoint-lugares choques-cache codificar codificar-rapido cores-canhao desenho-cache gosma grade-adiada grade-fina grade-laco ima-grade lados-faixas miniatura-cache montagem-editor passo-js preparar-pista quadro-recorte reuso-editor setas-caixa worker-testar"
ORDEM="batalha-vetor grade-fina preparar-pista grade-laco miniatura-cache gosma setas-caixa reuso-editor lados-faixas montagem-editor arrasto-reuso ima-grade quadro-recorte choques-cache canhao-indice cores-canhao desenho-cache codificar codificar-rapido checkpoint-lugares"
G=$(git rev-parse --path-format=absolute --git-common-dir); T=$(mktemp -d); trap 'rm -r "$T"' EXIT
export GIT_ALTERNATE_OBJECT_DIRECTORIES="$G/objects" GIT_OBJECT_DIRECTORY="$T"
nova() { case " $SEIS " in *" $1 "*) echo "$NOVAS$1";; *) echo "origin/pr/$1";; esac; }
par() { git merge-tree --write-tree --name-only "$1" "$2" > "$T/saida" 2>&1; local s=$?; [ $s = 0 ] && echo limpo || { [ $s = 1 ] && echo "CONFLITO:$(sed -n '2,/^$/p' "$T/saida" | tr '\n' ' ')" || echo "ERRO $s"; }; }
n=0; mud=0
for a in $SEIS; do for b in $TODOS; do
  [ "$a" = "$b" ] && continue
  case " $SEIS " in *" $b "*) [[ "$a" > "$b" ]] && continue;; esac
  x=$(par "origin/pr/$a" "origin/pr/$b"); y=$(par "$(nova $a)" "$(nova $b)"); n=$((n+1))
  [ "$x" != "$y" ] && mud=$((mud+1))
  { [ "$x" != limpo ] || [ "$y" != limpo ]; } && echo "$a + $b: antes=$x depois=$y"
done; done
echo "pares=$n mudaram=$mud"
for lado in antes depois; do
  c=$(git rev-parse d0b95eca); lista=""
  for b in $ORDEM; do
    r=origin/pr/$b; [ $lado = depois ] && r=$(nova $b)
    if a=$(git merge-tree --write-tree --name-only $c $r); then a=${a%%$'\n'*}; c=$(git commit-tree "$a" -p $c -p $r -m x)
    else lista="$lista $b"; fi     # (o que conflita fica fora da sequência)
  done
  echo "sequência $lado: fora por conflito:${lista:- nenhum} | árvore ${c:0:0}$(git rev-parse $c^{tree})"
done
