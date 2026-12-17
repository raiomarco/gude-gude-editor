#!/usr/bin/bash
# F114b: base d0b95ec em 911×697 (DPR 1 nos índices 69 e 72, DPR 2 no 72)
# até reproduzir os três alvos com RGBA idêntico.
# Ordem: 2 × 300 em trios, depois 300 em pares e 300 com página isolada,
# sempre só nos casos que ainda faltam. Roda dentro da unidade, via f114b-carga.sh.
# Uso: bash f114b.sh <t> <raiz da auditoria> [etapas]
set -euo pipefail
t=$1 aud=$2
etapas=${3:-trio1:3 trio2:3 par1:2 iso1:1}
s=$t/f114b
ref=$aud/bancada/f114/dados/rgba
export LADO=base
lotes=()
faltam() { (cd "$aud" && python3 -I "$s/f114b-conferir.py" faltam "$ref" "${lotes[@]}"); }
mhz() { awk -F': *' '/^processor/ {p=$2} /^cpu MHz/ && p>=8 && p<=15 {s+=$2; n++} END {printf "mhz8-15 %.0f\n", s/n}' /proc/cpuinfo; }
for etapa in $etapas; do
  saida=b-${etapa%%:*} n=${etapa##*:}
  case $n in 3) export FORMATO=trio;; 2) export FORMATO=par;; 1) export FORMATO=isolada;; *) exit 2;; esac
  rc=0; lista=$(faltam) || rc=$?
  if [[ $rc == 3 ]]; then echo "F114b: três alvos reproduzidos"; break; fi
  [[ $rc == 0 ]]
  python3 -I "$s/f114b-preparar.py" "$t" "$saida" "$n"
  lotes+=("$t/visual/e/$saida")
  while read -r serie caso <&3; do
    rc=0; agora=$(faltam) || rc=$?
    if [[ $rc != 0 && $rc != 3 ]]; then exit "$rc"; fi
    if [[ $rc == 3 ]] || ! grep -qx "$serie $caso" <<< "$agora"; then continue; fi
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
    echo "== $saida $FORMATO $serie $caso"
    date -Is
    cat /proc/loadavg
    mhz
    python3 -I "$t/$saida/controles.py" "$t/visual" "$serie" "$caso" 72 "${TOTAL:-300}" 0 < /dev/null
    date -Is
    cat /proc/loadavg
    mhz
  done 3<<< "$lista"
done
rc=0; faltam || rc=$?
echo "F114b: fim, faltam=$rc (3 = nenhum)"
date -Is
