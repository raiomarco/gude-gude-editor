#!/usr/bin/bash
# Esta unidade só ocupa a vaga durante cada etapa, depois dos pares oficiais.
set -euo pipefail
a=$1
b=$2
while systemctl --user is-active --quiet gude-f105-corridas.service || systemctl --user is-active --quiet gude-f105-memoria.service || systemctl --user is-active --quiet gude-f105-perfil.service; do
  timeout 6 sleep 5
done
for pasta in "$a" "$b"; do
  bash "$pasta/roteiros/rodar.sh" "$pasta" a18 a17 checkpoint superficies fria fisica
done
bash "$a/roteiros/rodar.sh" "$a" fluxo r5 seis-cortes
node "$a/roteiros/verificar.mjs" "$a/evidencias" > "$a/evidencias/verificacao.json"
node "$b/roteiros/verificar.mjs" "$b/evidencias" final "$a/evidencias" > "$b/evidencias/verificacao.json"
