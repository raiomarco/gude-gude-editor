#!/usr/bin/bash
set -euo pipefail
nome=${1:?}
shift
pasta=/tmp/gude-f90-prova
opcoes=()
if [[ ${F90_WAIT:-0} = 1 ]]; then opcoes+=(--wait); fi
systemd-run --user "${opcoes[@]}" --unit="gude-f90-$nome" --collect -p WorkingDirectory="$PWD" \
  -p "StandardOutput=append:$pasta/log/$nome.log" -p StandardError=inherit "$pasta/unidade.sh" "$nome" "$@"
