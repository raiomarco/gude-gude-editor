#!/usr/bin/bash
set -euo pipefail
acao=${1:?}
perfil=${2:?}
export TMPDIR=${3:?}
shift 3
aqui=$(cd "$(dirname "$0")" && pwd)
case "$perfil" in
  b|c|software) cpus=20-27; node_cpu=28 ;;
  rtx) cpus=4-11; node_cpu=28 ;;
  *) exit 2 ;;
esac
exec "$aqui/carga.sh" "$acao-$perfil" taskset -c "$cpus" \
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c "$node_cpu" \
  node "$aqui/medir.mjs" "$acao" "$perfil" "$TMPDIR" "$@"
