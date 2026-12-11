#!/usr/bin/bash
set -euo pipefail
d=/tmp/gude-rtx4-test
etapa=$1
descricao=$2
shift 2
systemd-run --user --unit="gude-rtx4-$etapa" --collect --working-directory="$PWD" \
  --property="StandardOutput=append:$d/logs/$etapa-unidade.log" --property="StandardError=inherit" \
  "$d/bin/carga.sh" "$etapa" "$descricao" "$@"
