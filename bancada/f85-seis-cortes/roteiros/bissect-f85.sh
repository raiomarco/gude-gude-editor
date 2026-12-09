#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
sha=$(git rev-parse "${1:?Informe a revisão}")
nome=${2:-${sha:0:8}}
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CPUS=4-11 F73_TAMANHOS=1280x720 F73_DPRS=1,2 F73_SEM_WORKER=candidata F84_CUSTO=2
export F73_REFERENCIA="$pasta/../ref-extra-rtx-2.jsonl"
export F73_SCOPE="$R5B_UNIDADE-rtx"
if ! git show "$sha:externo.js" | node --input-type=module --check >/dev/null 2> "$pasta/f81/evidencias/sintaxe-$nome.log"; then
  export F85_HISTORICO=1
else
  export F85_HISTORICO=0
fi
saida="$pasta/f81/evidencias/bissect-$nome.jsonl"
codigo=0
taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$pasta/f81/3d/medir-bissect-f85.mjs" prova rtx "$sha" '^(cima4-queda-2|tudo-caro-queda-1)$' \
  > "$saida" || codigo=$?
jq -ecs --arg sha "$sha" --argjson historico "$F85_HISTORICO" '
  [ .[] | select(.tipo == "revalidacao") ] as $casos |
  {sha:$sha,reparoHistorico:($historico==1), casos:[$casos[]|{nome:.caso.nome,rgba:[.rgba[]|select(.>=40 and .<=92)],fisica,aberturaIgual}],
    erros:[.[]|select(.tipo == "erro")|.erro]} |
  . + {resultado:(if (.casos|length)!=2 or (.erros|length)>0 or any(.casos[]; (.fisica|length)>0) then "inconclusivo"
    elif any(.casos[]; (.rgba|length)>0) then "ruim" else "bom" end)}
' "$saida" | tee "$pasta/f81/evidencias/bissect-$nome-resumo.json"
if (( codigo )); then printf 'Harness saiu com %s\n' "$codigo"; fi
