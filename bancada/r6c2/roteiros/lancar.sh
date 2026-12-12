#!/usr/bin/bash
set -euo pipefail
t=$1
etapa=$2
shift 2
nome=$etapa
if [[ $etapa == perturbacao ]]; then nome=$etapa-$1; fi
ambiente=()
if [[ $etapa == contexto ]]; then
  conjunto=$(realpath bancada/r6c2/evidencias/ladrilhos/conjunto-base.json)
  ambiente+=(--setenv=R6C2_CONJUNTO="$conjunto")
fi
cat /proc/loadavg
# carga.sh confere o load e as linhas sob o mesmo lock, antes de ocupar a vaga.
exec systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" "${ambiente[@]}" --wait --pipe \
  bash "$t/carga.sh" "$nome" bash "$t/rodada.sh" "$t" "$etapa" "$@"
