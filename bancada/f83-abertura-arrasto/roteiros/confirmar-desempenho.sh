#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
ev="$pasta/f81/evidencias"
sha=$1
status=0
fila() {
  taskset -c 28 node "$pasta/resumir-desempenho.mjs" "$1" |
    jq -rs 'map(select(.alerta and .pares == 3).caso) | unique | join("|")'
}
for perfil in a b c; do
  origem="$ev/reteste-corrida-$perfil.jsonl"
  [[ -s $origem ]] || continue
  filtro=$(fila "$origem")
  [[ -n $filtro ]] || continue
  F83_MS=18000 F83_CORRIDA_SAIDA=reteste-corrida-longo F83_CORRIDA_FILTRO="^($filtro)$" \
    bash "$pasta/desempenho-f83.sh" "$sha" corrida "$perfil" || status=1
done
for perfil in a b c; do
  origem="$ev/reteste-editor-$perfil.jsonl"
  [[ -s $origem ]] || continue
  filtro=$(fila "$origem")
  [[ -n $filtro ]] || continue
  F82_QUADROS=360 F82_SAIDA="reteste-editor-longo-$perfil" \
    bash "$pasta/f81/rodar-f81.sh" ganho-f82 "$sha" "$perfil" "^($filtro)-" || status=1
done
exit "$status"
