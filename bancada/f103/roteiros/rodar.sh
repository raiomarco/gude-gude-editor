#!/usr/bin/bash
set -euo pipefail
t=$1
r=$t/roteiros
e=$t/evidencias
export F103_EVIDENCIAS="$e" F103_LIMITE=${F103_LIMITE:-$(( $(date +%s) + 10800 ))}
mkdir -p "$e" "$t/tmp"
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE=gude-f103-tela-$$
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_LAUNCHER="$t/bancada295/bancada/rodada-v2.9/navegador.sh"
etapa() {
  local nome=$1 rc=0
  local -x VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
  if [[ $nome = *software* ]]; then unset VK_DRIVER_FILES; fi
  shift
  if [[ -e "$e/etapas.tsv" ]] && awk -F '\t' -v n="$nome" '$2==n {ultimo=$3} END {exit ultimo!="0"}' "$e/etapas.tsv"; then return; fi
  bash "$r/carga.sh" "$nome" "$@" > "$e/$nome.log" 2> "$e/$nome.err" || rc=$?
  exec 8>"$t/registro.lock"
  flock -x 8
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" | tee -a "$e/etapas.tsv"
  if [[ $rc == 0 ]]; then
    if [[ $nome == fria ]]; then python3 -I "$r/memoria.py" "$e" fria; fi
    node "$r/verificar.mjs" "$e" parcial > "$e/verificacao.json"
    if [[ ${F103_PUBLICAR:-0} == 1 ]]; then
      bash "$r/publicar.sh" "$t" "$nome.log" "$nome.err" verificacao.json
    fi
  fi
  flock -u 8
  return "$rc"
}
x11=(xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28)
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
m=$t/bancada/testar-ciclo/medir-f94.mjs
shift
for grupo in "$@"; do
  case "$grupo" in
    gpu) etapa "$grupo" "${x11[@]}" node "$r/$grupo.mjs" "$t";;
    a17) etapa a17 "${x11[@]}" node "$t/a17.mjs" "$t";;
    a18) for perfil in rtx software; do etapa "a18-$perfil" "${x11[@]}" node "$t/a18.mjs" "$t" "$perfil"; done;;
    superficies)
      for perfil in rtx software; do for dpr in 1 2; do
        etapa "superficies-$perfil-$dpr" "${x11[@]}" node "$t/superficies.mjs" "$perfil" "$dpr"
      done; done;;
    fria) etapa fria "${x11[@]}" node "$m" --so-carga "$t/base" "$t/base" "$t/ciclo";;
    memoria)
      for rep in 1 2 3; do
        for pista in maratona longa; do
          etapa "memoria-$pista-$rep" env F103_RODADA="$rep" "${x11[@]}" node "$m" --so-ciclos --ciclos 30 --pistas "$pista" "$t/base" "$t/ciclo"
        done
      done
      python3 -I "$r/memoria.py" "$e" resumo > "$e/memoria.jsonl";;
    fisica) etapa fisica bash "$r/fisica.sh" "$t" ciclo;;
    checkpoint) etapa checkpoint taskset -c 18 node --no-warnings "$r/checkpoint.mjs" "$t" ciclo;;
    fluxo-*-dpr?-?ms|r5-*-dpr?-?ms|seis-cortes-*-dpr?-?ms)
      [[ $grupo =~ ^(fluxo|r5|seis-cortes)-(rtx|software)-dpr([12])-([29])ms$ ]]
      etapa "$grupo" bash "$r/navegador.sh" "$t" "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}" "${BASH_REMATCH[4]}" 1;;
    fluxo|r5|seis-cortes)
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
