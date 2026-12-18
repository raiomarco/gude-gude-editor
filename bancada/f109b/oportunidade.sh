#!/usr/bin/bash
# Entre perfis, aproveite a vaga já registrada pela unidade de imagem.
set -euo pipefail
t=$1 a=$2
if [[ ! -e $t/software.ok ]] && awk '{exit $1>=10}' /proc/loadavg; then
  rc=0
  bash "$a/ganho.sh" "$t" "$a" >> "$t/ganho.log" 2>&1 || rc=$?
  printf '%s\tganho\t%s\n' "$(date -Is)" "$rc" >> "$t/visual/e/etapas.tsv"
  if [[ $rc != 0 && $rc != 3 ]]; then tail "$t/ganho.log" >&2; exit "$rc"; fi
fi
if [[ ! -e $t/falha-repintura ]]; then
  node "$a/repinturas.mjs" "$t" "$a" >> "$t/repinturas.log" 2>&1 || touch "$t/falha-repintura"
fi
if [[ -e "$t/publicar-auditoria" ]]; then
  bash "$a/registrar.sh" "$t" "$a" >> "$t/registrar.log" 2>&1 || echo "Falha no registro em $(date -Is)" >> "$t/registrar.log"
fi
# A carga pode mudar durante a série de controles anterior ao perfil.
while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
printf '%s\t' "$(date -Is)" >> "$t/carga-perfis.tsv"
cat /proc/loadavg >> "$t/carga-perfis.tsv"
