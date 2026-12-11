#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
roteiros=$(cd "$(dirname "$0")" && pwd)
cp "$roteiros/medir-perturbar.mjs" "$p/oficial/3d/"
cp "$roteiros/rodar-perturbacao.sh" "$p/"
cp "$p/oficial/3d/pagina.mjs" "$p/oficial/3d/pagina-perturbar.mjs"
patch -d "$p" -p1 < "$roteiros/prefixo-perturbacoes.patch"
gzip -dc "$roteiros/../evidencias/f73-rtx-w0-alternado-preload-otim.jsonl.gz" |
  jq -c 'select(.tipo=="tomada" and .caso.nome=="cima4-queda-2" and .caso.w==1920) | {caso,cameras,cortes}' \
  > "$p/camera-perturbar.json"
test "$(wc -l < "$p/camera-perturbar.json")" = 1
