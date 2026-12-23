#!/usr/bin/bash
# Uso: unidade.sh <etapa> <prazo HH:MM>
set -euo pipefail
a=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$a/dados"
systemctl --user reset-failed "gude-f121t-$1" 2>/dev/null || true
systemd-run --user --slice=app-carga.slice --unit="gude-f121t-$1" --collect --nice=10 \
  -p Restart=on-abnormal --working-directory="$a" \
  -p StandardOutput="append:$a/dados/$1.log" -p StandardError=inherit \
  python3 -I "$a/campanha.py" "$1" "$(date -d "$2" +%s)"
