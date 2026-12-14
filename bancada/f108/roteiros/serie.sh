#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t/aud"
shift
e=$t/evidencias
rodar() {
  local nome=$1 rc=0
  local -a cmd
  case $nome in
    fisica-*) cmd=(bash "$t/roteiros/fisica.sh" "$t" "${nome#fisica-}");;
    *) cmd=(bash "$t/roteiros/prova.sh" "$t" "$nome");;
  esac
  if [[ $nome = ganho ]]; then
    bash "$t/roteiros/carga.sh" "$nome" "${cmd[@]}" >> "$e/$nome.log" 2>> "$e/$nome.err" || rc=$?
  else
    bash "$t/roteiros/carga.sh" "$nome" "${cmd[@]}" > "$e/$nome.log" 2> "$e/$nome.err" || rc=$?
  fi
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" >> "$e/etapas.tsv"
  if (( rc )); then exit "$rc"; fi
}
for nome in "$@"; do
  if [[ $nome =~ ^(r5|seis-cortes|fluxo|grupo) ]] && ! test -e "$e/medido" && awk '{exit !($1<10)}' /proc/loadavg; then
    export F108_INTERCALAR=1
    rodar ganho
    unset F108_INTERCALAR
  fi
  rodar "$nome"
done
