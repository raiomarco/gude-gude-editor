#!/usr/bin/bash
set -euo pipefail
raiz=$(cd "$(dirname "$0")" && pwd)
pasta="$raiz/f81"
evidencias="$pasta/evidencias"
sha=$1
status=0

fila() {
  taskset -c 28 node "$raiz/resumir-desempenho.mjs" "$1" |
    jq -rs 'map(select(.alerta and .pares == 3).caso) | unique | join("|")'
}

for perfil in a b; do
  filtro=$(fila "$evidencias/abertura-tempo-$perfil.jsonl")
  if [[ -n $filtro ]]; then
    F83_ABERTURA_SAIDA=reteste-abertura bash "$raiz/desempenho-f83.sh" "$sha" abertura "$perfil" "^($filtro)$" \
      || status=1
  fi
done
for perfil in a b c; do
  filtro=$(fila "$evidencias/ganho-corrida-$perfil.jsonl")
  if [[ -n $filtro ]]; then
    F83_MS=9000 F83_CORRIDA_SAIDA=reteste-corrida F83_CORRIDA_FILTRO="^($filtro)$" \
      bash "$raiz/desempenho-f83.sh" "$sha" corrida "$perfil" || status=1
  fi
done
for perfil in a b c; do
  filtro=$(fila "$evidencias/ganho-f82-$perfil.jsonl")
  if [[ -n $filtro ]]; then
    printf 'Reteste editor %s %s %s\n' "$perfil" "$filtro" "$(date -Is)"
    F82_QUADROS=144 F82_SAIDA="reteste-editor-$perfil" \
      bash "$pasta/rodar-f81.sh" ganho-f82 "$sha" "$perfil" "^($filtro)-" || status=1
  fi
done
exit "$status"
