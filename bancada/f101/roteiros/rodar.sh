#!/usr/bin/bash
set -euo pipefail
t=$1
r=$t/roteiros
e=$t/evidencias
mkdir -p "$e" "$t/tmp"
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE=gude-f101-tela-$$
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_LAUNCHER="$t/bancada295/bancada/rodada-v2.9/navegador.sh"
etapa() {
  local nome=$1 rc=0
  shift
  if [[ -e "$e/etapas.tsv" ]] && awk -F '\t' -v n="$nome" '$2==n {ultimo=$3} END {exit ultimo!="0"}' "$e/etapas.tsv"; then return; fi
  bash "$r/carga.sh" "$nome" "$@" > "$e/$nome.log" 2> "$e/$nome.err" || rc=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" | tee -a "$e/etapas.tsv"
  return "$rc"
}
x11=(xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28)
shift
for grupo in "$@"; do
  case "$grupo" in
    gpu|diagnostico|a17) etapa "$grupo" "${x11[@]}" node "$r/$grupo.mjs" "$t";;
    fisica) etapa fisica bash "$r/fisica.sh" "$t" ciclo;;
    checkpoint) etapa checkpoint taskset -c 18 node --no-warnings "$r/checkpoint.mjs" "$t" ciclo;;
    r5-*-dpr?-?ms|seis-cortes-*-dpr?-?ms)
      [[ $grupo =~ ^(r5|seis-cortes)-(rtx|software)-dpr([12])-([29])ms$ ]]
      etapa "$grupo" bash "$r/navegador.sh" "$t" "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}" "${BASH_REMATCH[4]}" 1;;
    r5|seis-cortes)
      for perfil in rtx software; do
        for dpr in 1 2; do
          for custo in 2 9; do
            etapa "$grupo-$perfil-dpr$dpr-${custo}ms" bash "$r/navegador.sh" "$t" "$grupo" "$perfil" "$dpr" "$custo" 1
          done
        done
      done;;
    *) exit 2;;
  esac
done
