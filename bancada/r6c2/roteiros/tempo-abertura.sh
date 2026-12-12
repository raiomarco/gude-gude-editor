#!/usr/bin/bash
set -euo pipefail
t=$1
while systemctl --user is-active --quiet gude-r6c2-fila-variantes31.service ||
      systemctl --user is-active --quiet gude-r6c2-fila-contexto.service ||
      systemctl --user is-active --quiet gude-r6c2-fila31.service ||
      systemctl --user is-active --quiet gude-r6c2-fila-desvios.service ||
      systemctl --user is-active --quiet gude-r6c2-coordenar.service; do sleep 10; done
for condicao in preload rede40 rede80; do
  if grep -q '"id":"v27".*"atingiu":true' "$t/dados"/diag-abertura-*.jsonl; then exit 0; fi
  nome=diag-abertura-base-$condicao
  arquivo="$t/dados/$nome"
  printf '%s %s\n' "$(date -Is)" "$nome"
  cat /proc/loadavg
  systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" --wait --pipe \
    bash "$t/carga.sh" "$nome" bash "$t/desvios.sh" "$t" abertura "base-$condicao" 300 4 \
    > "$arquivo.jsonl" 2> "$arquivo.err" || { tail -20 "$arquivo.err" >&2; exit 1; }
  printf '%s OK\n' "$nome"
done
