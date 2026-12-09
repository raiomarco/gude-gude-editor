#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=$1
shift
export F79_BASE=fbe8957 F79_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F79_PARES=3 F79_WORKERS=1 F79_QUEDAS=1 F79_DPRS=1,2
export F79_MS="${F84_MS:-4500}" F79_QUADROS="${F84_QUADROS:-18}"
git show 9be1e45:bancada/oficial-imagem/fita.patch > "$TMPDIR/fita.patch"
git show 9be1e45:bancada/desenho-deterministico/quadros.mjs > "$TMPDIR/quadros.mjs"
patch -s "$TMPDIR/quadros.mjs" "$TMPDIR/fita.patch"
etiqueta=${F84_ETIQUETA:+$F84_ETIQUETA-}
read -r -a modos <<< "${F84_MODOS:-fita janela}"
for perfil in "$@"; do
  if [[ $perfil == a ]]; then export F79_CPUS=4-11; else export F79_CPUS=20-27; fi
  for modo in "${modos[@]}"; do
    printf '%s %s %s %s\n' "$(date -Is)" "$modo" "$perfil" "$sha"
    export F79_SCOPE="$R5B_UNIDADE-$etiqueta$modo-$perfil"
    taskset -c "$F79_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
      taskset -c 28 node "$pasta/f79/medir.mjs" "$modo" "$perfil" "$sha" "${F84_FILTRO:-.*}" \
      > "$pasta/evidencias/ganho-$etiqueta$modo-$perfil.jsonl"
  done
done
