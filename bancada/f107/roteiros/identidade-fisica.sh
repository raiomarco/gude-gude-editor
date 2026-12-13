#!/usr/bin/bash
set -euo pipefail
for arquivo in fisica.js blocos.js tartaruga.js versao.js rapier2d-compat-0.14.0.es.js; do
  base=$(git rev-parse b340a53:"$arquivo")
  for ref in b340a53 "$@"; do
    blob=$(git rev-parse "$ref:$arquivo")
    [[ $blob = "$base" ]]
    printf '%s\t%s\t%s\n' "$(git rev-parse "$ref")" "$arquivo" "$blob"
  done
done
