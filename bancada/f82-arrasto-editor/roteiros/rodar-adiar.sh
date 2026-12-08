#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=${1:?Informe o SHA do protótipo que adia a sonda}
status=0
for perfil in rtx b; do
  printf 'início fase F73 %s %s\n' "$perfil" "$(date -Is)"
  bash "$pasta/rodar-f81.sh" f73 "$sha" "$perfil" || status=1
  printf 'fim fase F73 %s %s\n' "$perfil" "$(date -Is)"
done
for perfil in a b; do
  F82_SAIDA="adiar-editor-$perfil" \
    bash "$pasta/rodar-f81.sh" editor-f82 "$sha" "$perfil" '^1280x720-dpr[12]-w[01]-[29]$' || status=1
done
exit "$status"
