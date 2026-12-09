#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
read -r v29 otimizada pagina < "$p/evidencias/revisoes.tsv"
bash "$p/roteiros/resumir-web.sh"
F88_FASES='otimizada-a v29-a' bash "$p/roteiros/retestar-camera.sh"
F88_MODULOS=f79-camera F88_PERFIS=b bash "$p/roteiros/medir-navegador.sh" "$otimizada" "$v29"
bash "$p/roteiros/resumir-web.sh"
shopt -s nullglob
arquivos=("$p/evidencias/"camera-*.jsonl "$p/evidencias/otimizada-b.jsonl" "$p/evidencias/v29-b.jsonl")
node "$p/roteiros/conferir-camera-web.mjs" "${arquivos[@]}" > "$p/evidencias/conferencia-camera-web.jsonl"
