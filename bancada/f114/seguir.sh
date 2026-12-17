#!/usr/bin/bash
# Começar após o lançamento da base. Uma falha de coleta impede a transição.
set -euo pipefail
t=$1
cd "$t/visual/aud"
while systemctl --user is-active --quiet gude-f114-base.service; do sleep 30; done
test ! -d "$t/visual/e/opt"
python3 -I "$t/conferir.py" "$t/visual/e" > "$t/base.tsv"
awk -F '\t' 'NR>1 && $5==1 { if($7!=300) exit 1; n++ } END { if(n!=5) exit 1 }' "$t/base.tsv"
if awk -F '\t' 'NR>1 && $5==1 && $6==0 { achou=1 } END {exit !achou}' "$t/base.tsv"; then
  bash "$t/r/lancar.sh" "$t" opt bash "$PWD/bancada/f114/trios.sh" "$t" opt
fi
