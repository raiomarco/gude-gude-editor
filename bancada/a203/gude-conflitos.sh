#!/bin/bash
set -eu
while read -r ref sha estado tree; do
  [[ $estado == conflito ]] || continue
  base=$(git merge-tree --write-tree --name-only 4c7ba5b6 "$sha") && { echo "$ref novo"; continue; }
  echo "$ref v3.0 pura: $(echo "$base" | sed -n '2p')"
  arquivo=$(echo "$base" | sed -n '2p')
  if [[ $arquivo == *.js && $arquivo != rapier* ]]; then
    git show "$tree:$arquivo" | awk '/^<<<<<<< / {l=NR; print l, anterior; getline; print ($0 ~ /^>>>>>>>/ ? "(sem linhas)" : substr($0,1,125))} /^=======/ {getline; print ($0 ~ /^>>>>>>>/ ? "(sem linhas)" : substr($0,1,125))} /^>>>>>>>/{print NR-l,"linhas"} {anterior=substr($0,1,110)}'
  fi
done < bancada/a203/dados/mesclas.txt
