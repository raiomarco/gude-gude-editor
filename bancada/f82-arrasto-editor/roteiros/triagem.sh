#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
status=0
for rev in "$@"; do
  for perfil in b a; do
    F82_SO_GESTOS=1 F82_SAIDA="triagem-pixels-$perfil-$rev" \
      bash "$pasta/rodar-f81.sh" editor-f82 "$rev" "$perfil" '^1280x720-dpr[12]-w0-[29]$' || status=1
  done
  F82_SAIDA="triagem-ganho-b-$rev" \
    bash "$pasta/rodar-f81.sh" ganho-f82 "$rev" b || status=1
done
exit "$status"
