#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
exec env GUDE_FRENTE=58 "$aqui/rodar.sh" "$@"
