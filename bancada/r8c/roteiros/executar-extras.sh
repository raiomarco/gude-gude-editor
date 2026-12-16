set -euo pipefail
t=$1
cd "$t/aud"
esperar() { while ! awk '{exit ($1>60)}' /proc/loadavg; do timeout 30 sleep 30 || true; done; }
if [[ ! -s "$t/ensaio/checkpoints/pistas.json" ]];then
  node "$t/ensaio/checkpoints/scripts/pistas.mjs" > "$t/e/bandeiras.log"
fi
for p in a b;do
  for nome in arrasto-$p-w0 arrasto-$p-w1 checkpoints-$p; do
    if [[ -f "$t/e/$nome.ok" ]]; then continue; fi
    esperar
    echo "$(date -Is) $nome"
    bash "$t/ensaio/navegador.sh" "$t/ensaio" "${nome%%-*}" "$p" "${nome##*w}" > "$t/e/$nome.jsonl"
    date -Is > "$t/e/$nome.ok"
  done
done
