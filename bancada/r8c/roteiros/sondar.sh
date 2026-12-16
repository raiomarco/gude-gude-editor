set -euo pipefail
t=$1
cd "$t"
serie=r5-rtx-1-2-w1
caso=f52/2/cima4/3d
for intervalo in 0 35 200; do
  shopt -s nullglob
  if jq --arg caso "$caso" 'select(.tipo=="controle" and .caso==$caso and (.hashes[42]|startswith("56dc5cd5d9c8bb22")))' visual/e/"$serie".jsonl visual/e/controles/"$serie"_f52-2-cima4-3d_42_*.jsonl 2>/dev/null | grep '"tipo"' > /dev/null; then break; fi
  while ! awk '{exit ($1>60)}' /proc/loadavg; do timeout 30 sleep 30 || true; done
  echo "$(date -Is) intervalo $intervalo"
  python3 -I "$t/r/controles.py" "$t/visual" "$serie" "$caso" 42 30 "$intervalo"
done
