#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?Informe o diretório temporário da preparação}"
modo=${1:?Informe sonda, matriz ou fita}
saida=${2:?Informe o arquivo de saída}
shift 2
export F62_BACKEND=${F62_BACKEND:-software}
case "$F62_BACKEND" in
  software) export F49_CPUS=20-27 F62_RENDER_CPU=20 ;;
  rtx) export F49_CPUS=4-11 F62_RENDER_CPU=4 ;;
  *) exit 1 ;;
esac
fila="$HOME/liderancas/carga.tsv"
chave="gude-f68-$modo-$F62_BACKEND-$$"
export F42_SCOPE="$chave-chromium" TMPDIR="$F42_TEMP"
export F42_GESTOS=peca F42_N=200
(
  flock -x 9
  read -r carga _ < /proc/loadavg
  awk -v n="$carga" 'BEGIN { exit (n > 60) }' || { printf 'Carga acima de 60: %s\n' "$carga" >&2; exit 1; }
  while read -r pid; do
    if kill -0 "$pid" 2>/dev/null; then
      printf 'Outra unidade pesada do GUDE está ativa: PID %s\n' "$pid" >&2
      exit 1
    fi
  done < <(awk -F '\t' '$1 == "gude" && $5 ~ /^[0-9]+$/ { print $5 }' "$fila")
  printf 'gude\t%s\t%s\tF68 %s Chromium %s, Node e Xvfb 28, 4 GiB\t%s\n' \
    "$chave" "$(date -Is)" "$F62_BACKEND" "$F49_CPUS" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  if systemctl --user --quiet is-active "$F42_SCOPE.scope"; then
    systemctl --user stop "$F42_SCOPE.scope" || true
  fi
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
rodar() {
  taskset -c 28 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    node "$F42_TEMP/f50/medir.mjs" "$@"
}
if [[ $modo == matriz ]]; then
  export F42_BASE=0741412
  export F42_CASOS=${F42_CASOS:-longe,mista,recorte,choque,campo,largura,sobreposicao,mista-camera,retas-camera}
  resultado=0
  for F49_DPR in ${F62_DPRS:-1 2}; do
    for F49_CUSTO in ${F62_CUSTOS:-2 9}; do
      export F49_DPR F49_CUSTO
      if rodar prova "$saida" "$@"; then
        continue
      else
        codigo=$?
        if [[ $codigo != 2 ]]; then exit "$codigo"; fi
        resultado=2
      fi
    done
  done
  exit "$resultado"
elif [[ $modo == fita || $modo == sonda ]]; then
  export F42_BASE=b953bc6
  if [[ $modo == sonda ]]; then
    export F68_SONDA=1 F68_TRACE=${F68_TRACE:-1}
    export F42_CASOS=${F42_CASOS:-longe,mista,mista-setas} F42_TAXAS=${F42_TAXAS:-4}
    if [[ $# == 0 ]]; then set -- "$F42_BASE"; fi
  fi
  if [[ $F62_BACKEND == rtx ]]; then
    export F42_TAXAS=${F42_TAXAS:-1}
  else
    export F42_TAXAS=${F42_TAXAS:-4,6}
  fi
  rodar fita "$saida" "$@"
else
  exit 1
fi
