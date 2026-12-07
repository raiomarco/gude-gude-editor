#!/usr/bin/bash
set -euo pipefail

perfil=${1:?Use software ou rtx}
etapa=${2:?Use pixel, tempo, ciclo ou fisica}
mkdir -p "${3:?Informe uma pasta exclusiva para a etapa}"
saida=$(realpath "$3")
candidata=$(git rev-parse "${4:?Informe o commit da candidata}^{commit}")
shift 4
apoio=$(cd "$(dirname "$0")" && pwd)
fila="$HOME/liderancas/carga.tsv"
chave="gude-f74-f52-$perfil-$etapa-$$"

registrar() {
  flock -x 9
  if ! awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg; then
    echo 'Load1 acima de 60.' >&2
    exit 61
  fi
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then
      echo "Outra unidade GUDE está ativa ($pid)." >&2
      exit 62
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF74 matriz F52 %s %s\t%s\n' "$chave" "$(date -Is)" "$perfil" "$etapa" "$$" >> "$fila"
}

limpar() {
  flock -x 9
  awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
  mv "$fila.$chave" "$fila"
}

registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

if [[ $etapa == fisica ]]; then
  mkdir -p "$saida"/{apoio,base,candidata}
  git archive d7d9966 bancada | tar -x -C "$saida/apoio"
  git archive 0741412 | tar -x -C "$saida/base"
  git archive "$candidata" | tar -x -C "$saida/candidata"
  for modulo in fisica.js blocos.js desenho.js rapier2d-compat-0.14.0.es.js; do
    cmp "$saida/base/$modulo" "$saida/candidata/$modulo"
  done
  for sufixo in '' -extra -estresse -queda; do
    taskset -c 28 node "$saida/apoio/bancada/conferir.mjs" comparar "$saida/candidata" "$saida/apoio/bancada/referencia-d2f2987$sufixo.json"
  done
  exit
fi

export F52_REPO=$(git rev-parse --show-toplevel)
export F52_CANDIDATO="$candidata" F52_PERFIL="$perfil" F46_TEMP="$saida" TMPDIR="$saida" F52_FILA="$fila"
export F46_ESCOPO="$chave-chromium"
export F46_CHROMIUM=${F46_CHROMIUM:-"$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"}
case "$perfil" in
  rtx) export F52_BROWSER_CPUS=4-11 F52_INTERVALO_RTX=200 ;;
  software) export F52_BROWSER_CPUS=20-27 ;;
  *) exit 2 ;;
esac

cp "$apoio/chromium.sh" "$saida"
sed 's/cpuNode: 19/cpuNode: 28/' "$apoio/medir.mjs" > "$saida/medir.mjs"
git show 57958d7:bancada/worker-rtx/pagina.mjs > "$saida/pagina.mjs"
taskset -c "$F52_BROWSER_CPUS" xvfb-run -a -e "$saida/xvfb.err" -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$saida/medir.mjs" "$etapa" "$@"
