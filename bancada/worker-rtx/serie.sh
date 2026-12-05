#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
temporario=${1:?Informe o diretório temporário}
evidencias=${2:?Informe o diretório para as evidências}
mkdir -p "$temporario" "$evidencias"
"$aqui/executar.sh" "$temporario" aa > "$evidencias/aa.jsonl" 2> "$evidencias/aa.err"
"$aqui/executar.sh" "$temporario" pixel > "$evidencias/pixels.jsonl" 2> "$evidencias/pixels.err"
"$aqui/executar.sh" "$temporario" fisica > "$evidencias/fisica.txt" 2> "$evidencias/fisica.err"
