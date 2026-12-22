#!/bin/bash
set -eu
raiz=$(git rev-parse --show-toplevel)
cd "$raiz"
f=bancada/f139
out="${F139_OUT:-$f/resultados}"
mkdir -p "$out"
curta="${CURTA_REF:-${CANDIDATA:-57109e54}}"
base="${BASE_REF:-d0b95eca}"
worker="${WORKER_REF:-origin/pr/worker-testar}"
longa="${LONGA_REF:-7653e8c2}"

for arq in ganho-sem-worker.jsonl ganho-com-worker.jsonl; do
  test ! -e "$out/$arq" || { echo "Remova $out/$arq antes de rodar uma nova série" >&2; exit 1; }
done

rodar_nav() {
  if command -v xvfb-run >/dev/null 2>&1 && [ "$(uname -s)" = "Linux" ] && [ "${F139_HEADLESS:-0}" != "1" ]; then
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$@"
  else
    "$@"
  fi
}

rodar_nav node "$f/navegador.mjs" ganho "$out/ganho-sem-worker.jsonl" sem-worker "$curta" "$base" "$worker" "$longa"
rodar_nav node "$f/navegador.mjs" ganho "$out/ganho-com-worker.jsonl" com-worker "$curta" "$base" "$worker" "$longa"
node "$f/resumo.mjs" ganho "$out/ganho-sem-worker.jsonl" "$out/ganho-com-worker.jsonl" | tee "$out/resumo-ganho.tsv"
