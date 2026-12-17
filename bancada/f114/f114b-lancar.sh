#!/usr/bin/bash
# Lança a unidade da F114b. Rode na raiz da auditoria (branch aud/f114).
# Uso: bash bancada/f114/f114b-lancar.sh <t> <etapa> [etapas]
set -euo pipefail
t=$1 etapa=$2
shift 2
aud=$PWD
s=$t/f114b
# Cópia própria: a unidade não lê arquivos da worktree, que pode mudar durante a coleta.
mkdir -p "$s"
cp bancada/f114/f114b.sh bancada/f114/f114b-preparar.py bancada/f114/f114b-conferir.py bancada/f114/f114b-carga.sh "$s/"
while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do timeout 30 sleep 30 || true; done
systemd-run --user --unit="gude-f114b-$etapa" --collect --working-directory="$aud" --setenv=TOTAL="${TOTAL:-300}" \
  -p StandardOutput="append:$t/f114b-$etapa.log" -p StandardError=inherit \
  /usr/bin/bash "$s/f114b-carga.sh" "$etapa" bash "$s/f114b.sh" "$t" "$aud" "$@"
