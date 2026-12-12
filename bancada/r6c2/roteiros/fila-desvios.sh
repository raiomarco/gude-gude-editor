#!/usr/bin/bash
set -euo pipefail
t=$1
shift
while systemctl --user is-active --quiet gude-r6c2-coordenar.service; do sleep 10; done
rodar() {
  local caso=$1 grupo=$2 n=$3 lote=$4
  local nome="diag-$caso-$grupo"
  local arquivo="$t/dados/$nome"
  if [[ -f "$arquivo.err" ]] && rg -q 'Finished with result: success' "$arquivo.err"; then return; fi
  printf '%s %s\n' "$(date -Is)" "$nome"
  cat /proc/loadavg
  systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" --wait --pipe \
    bash "$t/carga.sh" "$nome" bash "$t/desvios.sh" "$t" "$caso" "$grupo" "$n" "$lote" \
    > "$arquivo.jsonl" 2> "$arquivo.err" || { tail -30 "$arquivo.err" >&2; exit 1; }
  printf '%s OK\n' "$nome"
}
for etapa in "$@"; do
  case $etapa in
    chamadas) for caso in abertura porteira; do rodar "$caso" chamadas 1 1; done ;;
    controles) for caso in abertura porteira; do rodar "$caso" controles 30 2; done ;;
    reversoes)
      for caso in abertura porteira; do
        for grupo in ocioso snapshot miniaturas atlas texturas sonda-raster caminhos desenho; do
          rodar "$caso" "$grupo" 12 2
        done
        if [[ $caso == abertura ]]; then rodar abertura externo 12 2; else rodar porteira sem-limpeza 12 2; fi
      done ;;
    carga|preload|rede40|rede80)
      for caso in abertura porteira; do
        if ! grep -q '"atingiu":true' "$t/dados"/diag-"$caso"-base-*.jsonl 2>/dev/null; then
          rodar "$caso" "base-$etapa" 300 4
        fi
      done ;;
    *) exit 64 ;;
  esac
done
