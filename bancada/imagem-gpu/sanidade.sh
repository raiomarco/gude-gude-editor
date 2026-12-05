#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
: "${F44_TEMP:?Informe a pasta de trabalho para os dados da F44}"
mkdir -p "$F44_TEMP"
for executavel in f43 arch; do
  if [[ $executavel == f43 ]]; then
    bin=${F34_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
  else
    bin=${F44_CHROMIUM_ALTERNATIVO:-/usr/bin/chromium}
  fi
  for dpr in 1 2; do
    for rodada in 1 2; do
      alvo="$F44_TEMP/sanidade-$executavel-$dpr-$rodada"
      [[ ! -f $alvo.jsonl ]] || continue
      pasta=$(mktemp -d "$F44_TEMP/sanidade.XXXXXX")
      F34_CHROMIUM="$bin" F40_TEMP="$pasta" F40_FRENTE=f44 F40_CENA=a8 F40_QUADROS=30 F40_PROVA=1 \
        F40_FLUSH=nenhum F40_CPU_RENDERIZADOR=8 F40_SO_AA=1 F40_DPR="$dpr" F40_TAXA=1 \
        F40_CASOS_PROVA='[{"pista":"tudo-caro","n":1000,"vista":"toda-normal"},{"pista":"tudo-caro","n":1000,"vista":"zoom-arrasto"},{"pista":"tudo-caro","n":1000,"vista":"toda"}]' \
        "$aqui/../desenho-deterministico/executar.sh" v27 janela a > "$alvo.parcial"
      mv "$alvo.parcial" "$alvo.jsonl"
    done
  done
done
