#!/usr/bin/bash
# O coordenador não usa GPU. Cada série assume e libera a vaga via carga.sh.
set -euo pipefail
t=$1
cd "$t/aud/bancada/f110"
for nome in trio ambas espera carga sonda; do
  while systemctl --user is-active --quiet "gude-f110-$nome.service"; do sleep 15; done
  if [[ ! -e $t/e/$nome.jsonl ]]; then
    if [[ $nome = sonda ]]; then
      while ! awk 'NR==1{exit ($1>60)}' /proc/loadavg; do sleep 10; done
      systemd-run --user --unit=gude-f110-sonda --collect --wait --working-directory="$t" \
        /usr/bin/bash "$t/carga.sh" sonda taskset -c 8-15 /usr/bin/bash "$t/aud/bancada/f110/sonda.sh" "$t"
    else
      bash lancar.sh "$t" "$nome"
    fi
  fi
  if [[ $nome = sonda ]]; then
    [[ $(jq -s '[.[]|select(.tipo=="sonda")]|length' "$t/e/$nome.jsonl") = 8 ]]
  else
    [[ $(jq -s '[.[]|select(.tipo=="controle")]|length' "$t/e/$nome.jsonl") = 300 ]]
  fi
  gzip -cn "$t/e/$nome.jsonl" > "dados/$nome.jsonl.gz"
done
