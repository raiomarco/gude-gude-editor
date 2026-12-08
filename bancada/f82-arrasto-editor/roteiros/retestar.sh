#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
provas="$pasta/f81/evidencias"
sha=${1:?Informe o SHA}
status=0
resumo="$pasta/resumir-f82.mjs"

if jq -es 'any(.[]; .tipo == "revalidacao" and .aberturaIgual == false)' "$provas"/f73-rtx-w{0,1}.jsonl >/dev/null; then
  bash "$pasta/f81/retestar-aberturas.sh" "$sha" > "$provas/reteste-aberturas.jsonl" || status=1
fi

pareado() {
  taskset -c 28 node "$resumo" "$1" | jq -Rrs 'split("\n") | map(fromjson? | select(.pares == 3))'
}

cenarios() {
  local inicial reteste='[]'
  inicial=$(pareado "$1")
  if [[ -s ${2:-} ]]; then reteste=$(pareado "$2"); fi
  jq -nr --argjson inicial "$inicial" --argjson reteste "$reteste" '
    def alerta: (.metrica == "fps" and -.delta > .aa) or (.metrica == "p95" and .delta > .aa) or .recuos >= 2;
    ($reteste | group_by(.grupo) | map(select(length == 2 and all(.[]; alerta | not)) | .[0].grupo)) as $confirmados |
    ($inicial | map(select(alerta) | .grupo) | unique) - $confirmados | join("|")'
}

for perfil in a b c; do
  filtro=$(cenarios "$provas/ganho-f82-$perfil.jsonl")
  if [[ -n $filtro ]]; then
    F82_QUADROS=144 F82_SAIDA="reteste-editor-$perfil" \
      bash "$pasta/f81/rodar-f81.sh" ganho-f82 "$sha" "$perfil" "^($filtro)-" || status=1
  fi
  filtro=$(cenarios "$provas/ganho-corrida-$perfil.jsonl" "$provas/reteste-corrida-$perfil.jsonl")
  if [[ -n $filtro ]]; then
    if [[ $perfil == a ]]; then export F79_CPUS=4-11; else export F79_CPUS=20-27; fi
    export F79_SCOPE="$R5B_UNIDADE-$perfil-chromium"
    export F79_BASE=0e88584 F79_MS=9000 F79_WORKERS=0,1 F79_PARES=3
    export F79_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
    taskset -c "$F79_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
      taskset -c 28 node "$pasta/f81/f79/medir.mjs" janela "$perfil" "$sha" "^($filtro)$" \
      > "$provas/reteste-f82-corrida-$perfil.jsonl" || status=1
  fi
done
exit "$status"
