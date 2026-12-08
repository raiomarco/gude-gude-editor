#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=$1
status=0
etapa() {
  local nome=$1 codigo=0
  shift
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  if (( codigo )); then status=1; fi
}

abertura() (
  local perfil=$1 filtro=${2:-.*} teto=${3:-3}
  local cpus=20-27
  if [[ $perfil == a ]]; then cpus=4-11; fi
  export F81_BASE="${F83_BASE:-0e88584}" F81_PARES="$teto"
  export F79_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
  export F79_CPUS="$cpus" F79_SCOPE="$R5B_UNIDADE-abertura-$perfil"
  taskset -c "$cpus" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/abertura-f83.mjs" ganho "$perfil" "$sha" "$filtro" \
    > "$pasta/evidencias/${F83_ABERTURA_SAIDA:-abertura-tempo}-$perfil.jsonl"
)

corrida() (
  local perfil=$1
  local cpus=20-27
  if [[ $perfil == a ]]; then cpus=4-11; fi
  export F79_BASE="${F83_BASE:-0e88584}" F79_PARES="${F83_PARES:-3}" F79_MS="${F83_MS:-4500}" F79_WORKERS=0,1
  export F79_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
  export F79_CPUS="$cpus" F79_SCOPE="$R5B_UNIDADE-corrida-$perfil"
  taskset -c "$cpus" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/f79/medir.mjs" janela "$perfil" "$sha" \
    "${F83_CORRIDA_FILTRO:-^(cima4-normal-dpr1-w[01]|tudo-caro-queda-dpr2-w[01])$}" \
    > "$pasta/evidencias/${F83_CORRIDA_SAIDA:-ganho-corrida}-$perfil.jsonl"
)

case "${2:-tudo}" in
  abertura)
    etapa "abertura-$3" abertura "$3" "${4:-.*}" "${5:-3}"
    ;;
  corrida)
    etapa "corrida-$3" corrida "$3"
    ;;
  tudo)
    for perfil in a b; do etapa "abertura-$perfil" abertura "$perfil"; done
    for perfil in a b c; do etapa "corrida-$perfil" corrida "$perfil"; done
    for perfil in a b c; do
      etapa "editor-$perfil" bash "$pasta/rodar-f81.sh" ganho-f82 "$sha" "$perfil"
    done
    etapa fisica bash "$pasta/suite-f81.sh" "$sha" "${F83_PAGINA:-6f3d86e}" fisica
    ;;
esac
exit "$status"
