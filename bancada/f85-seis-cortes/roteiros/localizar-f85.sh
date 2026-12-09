#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
mapfile -t commits < <(git rev-list --first-parent --reverse a174470..fbe8957)
commits=(a174470 "${commits[@]}")
medir() {
  local i=$1 sha=${commits[$1]} nome="bissect-$1" resultado
  if ! [[ -s "$pasta/f81/evidencias/bissect-$i-resumo.json" ]]; then
    until "$pasta/lancar-f85.sh" "$nome" bash "$pasta/bissect-f85.sh" "$sha" "$i" >&2; do sleep 10; done
    until ! systemctl --user is-active --quiet "gude-f85-$nome.service"; do sleep 2; done
  fi
  resultado=$(jq -r .resultado "$pasta/f81/evidencias/bissect-$i-resumo.json")
  jq -c --argjson indice "$i" '.+{indice:$indice}' "$pasta/f81/evidencias/bissect-$i-resumo.json" >> "$pasta/bissecao.jsonl"
  printf '%s\n' "$resultado"
}
baixo=0
alto=$(("${#commits[@]}" - 1))
[[ $(medir "$baixo") == bom ]]
[[ $(medir "$alto") == ruim ]]
while (( alto - baixo > 1 )); do
  meio=$(((alto + baixo) / 2))
  encontrou=0
  for ((d=0; d<alto-baixo && !encontrou; d++)); do
    for i in "$((meio-d))" "$((meio+d))"; do
      (( i > baixo && i < alto )) || continue
      case $(medir "$i") in
        bom) baixo=$i; encontrou=1 ;;
        ruim) alto=$i; encontrou=1 ;;
      esac
      (( encontrou )) && break
    done
  done
  (( encontrou )) || exit 4
done
printf 'Último bom %s primeiro ruim %s\n' "${commits[$baixo]}" "${commits[$alto]}"
