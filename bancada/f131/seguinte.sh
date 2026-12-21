#!/usr/bin/bash
# A fila somente inicia a próxima etapa se a anterior concluiu a matriz dos 13.
set -euo pipefail
while systemctl --user is-active --quiet gude-f131-imagem; do sleep 30; done
[[ $(find bancada/f131/dados/imagem -maxdepth 1 -name 'treze-*.jsonl.gz' | wc -l) == 88 ]]
[[ ! -e bancada/f131/dados/fisica-gosma.log ]]
if [[ $(date +%s) -lt ${1:?limite} ]]; then
  uptime
  bash bancada/f131/unidade.sh gosma
fi
