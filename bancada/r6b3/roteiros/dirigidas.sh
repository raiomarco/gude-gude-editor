#!/usr/bin/bash
set -euo pipefail
t=$1
a=$2
R="$a/bancada/r6b3/roteiros"
export TMPDIR="$t/tmp" R5_TMP="$t/tmp"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_LAUNCHER="$t/bancada295/bancada/rodada-v2.9/navegador.sh"
x11=(xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28)
executar() { bash "$R/etapa.sh" "$t" "$a" "$@"; }
shift 2
for grupo in "$@"; do
  case "$grupo" in
    diagnosticos)
      export R5_SCOPE="gude-r6b3-diag-$$"
      executar diagnosticos "${x11[@]}" node "$R/diagnostico.mjs" "$t"
      ;;
    prazos-worker)
      export R5_SCOPE="gude-r6b3-prazos-$$"
      executar prazos-worker "${x11[@]}" node "$R/prazos-worker.mjs" "$t"
      ;;
    checkpoints)
      executar checkpoint-sincrono taskset -c 18 node --no-warnings "$R/checkpoint.mjs" "$t" desenho-cache
      executar checkpoint-worker taskset -c 18 node --no-warnings "$R/fisica-worker.mjs" "$t" checkpoint
      ;;
    fisica-worker)
      executar fisica-worker bash "$R/fisica.sh" "$t" worker
      ;;
    ganho)
      for perfil in rtx software; do
        alvos=()
        for alvo in desenho-cache worker-testar-a4; do
          if [[ ! -e $t/bloqueadas ]] || ! rg -Fxq "$alvo" "$t/bloqueadas"; then alvos+=("$alvo"); fi
        done
        if [[ ${#alvos[@]} = 0 ]]; then continue; fi
        R6B1_ALVOS=$(IFS=,; printf '%s' "${alvos[*]}")
        executar "ganho-$perfil" env R6B1_ALVOS="$R6B1_ALVOS" bash "$R/navegador.sh" "$t" tempo "$perfil" 1
      done
      ;;
    *) exit 2 ;;
  esac
done
