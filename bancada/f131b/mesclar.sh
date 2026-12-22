set -euo pipefail
a=$PWD/bancada/f131b
t=/tmp/gude-f131
atual=$(git rev-parse d0b95eca)
export GIT_AUTHOR_DATE='2026-12-21T19:30:00-0300' GIT_COMMITTER_DATE='2026-12-21T19:30:00-0300' GIT_AUTHOR_NAME=F131b GIT_COMMITTER_NAME=F131b GIT_AUTHOR_EMAIL=f131b@localhost GIT_COMMITTER_EMAIL=f131b@localhost
for p in codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor worker-testar lados-faixas batalha-vetor canhao-indice grade-laco setas-caixa cores-canhao passo-js gosma miniatura-cache choques-cache grade-adiada ima-grade codificar-rapido quadro-recorte; do
 head=$(awk -v p="$p" '$1==p{print $3}' "$a/dados/mesclas.tsv")
 if ! git merge-tree --write-tree "$atual" "$head" > "$t/b/merge"; then
  cat "$t/b/merge" >&2
  [[ $p == grade-adiada ]] || exit 1
  git show "$(head -1 "$t/b/merge"):externo.js" > "$t/b/conflito"
  [[ $(grep -c '^CONFLICT' "$t/b/merge") == 1 ]]
  sed '/^<<<<<<< /d; /^=======$/,/^>>>>>>> /d; s/criarSimulacao(RAPIER, teste.pista, opcoes);/criarSimulacao(RAPIER, teste.pista, { ...opcoes, adiarCelulas: noCheckpoint() });/' "$t/b/conflito" > "$t/b/resolvido"
  export GIT_INDEX_FILE=$t/b/indice
  git read-tree "$(head -1 "$t/b/merge")"
  git update-index --cacheinfo 100644,"$(git hash-object -w "$t/b/resolvido")",externo.js
  git write-tree > "$t/b/merge"
  unset GIT_INDEX_FILE
 fi
 tree=$(head -1 "$t/b/merge")
 novo=$(git commit-tree "$tree" -p "$atual" -p "$head" -m "F131b $p")
 printf '%s\t%s\t%s\t%s\t%s\n' "$p" "$atual" "$head" "$tree" "$novo"
 atual=$novo
done
