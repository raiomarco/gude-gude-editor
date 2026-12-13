#!/usr/bin/bash
set -euo pipefail
t=$1
shift
if [[ $1 = matriz ]]; then
  shift
  etapas=()
  for perfil in software rtx; do
    for dpr in 1 2; do
      for custo in 2 9; do
        for grupo in miniaturas fluxo r5 seis-cortes; do
          etapa=$grupo-$perfil-dpr$dpr-${custo}ms
          if [[ -f "$t/evidencias/etapas.tsv" ]] && awk -F '\t' -v n="$etapa" '$2==n {rc=$3; feita=1} END {exit !(feita && rc=="0")}' "$t/evidencias/etapas.tsv"; then continue; fi
          etapas+=("$etapa")
        done
      done
    done
  done
  set -- "${etapas[@]}"
fi
(( $# )) || exit 0
awk '{exit ($1>60)}' /proc/loadavg
systemd-run --user --unit="gude-f107-$1" --collect bash "$t/roteiros/serie.sh" "$t" "$@"
