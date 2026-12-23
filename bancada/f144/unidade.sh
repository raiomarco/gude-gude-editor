#!/bin/bash
# uso: unidade.sh <nome> <comando...>   (roda na app-carga.slice e espera)
nome=$1; shift
exec systemd-run --user --slice=app-carga.slice --wait --collect --unit="gude-f144-$nome" --working-directory="$PWD" \
  -p CPUQuota=400% -p Nice=10 -p StandardOutput="file:$PWD/bancada/f144/dados/$nome.log" -p StandardError="file:$PWD/bancada/f144/dados/$nome.err" \
  --setenv=PATH="$PATH" bash bancada/f144/carga.sh "$nome" "$@"
