#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
a="$p/auditoria/bancada/f88-fisica-leituras/evidencias"
e="$p/prova/f81/evidencias"
ref="$p/controles-seis"
read -r v29 otimizada pagina < "$p/evidencias/revisoes.tsv"
mkdir -p "$a/imagem"
shopt -s nullglob
for f in "$e"/{extra-*,f73-*,editor-f82-*,r5-*,iframes-*,seis-pagina-*}.jsonl; do
  gzip -n -c "$f" > "$a/imagem/${f##*/}.gz"
done
cp "$p/evidencias/etapas-imagem.log" "$a/"
camera=0
fluxos=0
node "$p/conferir-fluxos.mjs" "$e" "$p/prova/f81" "$otimizada" "$pagina" "$ref" \
  > "$a/conferencia-fluxos.jsonl" 2> "$p/evidencias/conferencia-fluxos.stderr" || fluxos=$?
node "$p/conferir-camera.mjs" "$e" "$ref" --pagina \
  > "$a/conferencia-camera.jsonl" 2> "$p/evidencias/conferencia-camera.stderr" || camera=$?
for arquivo in "$p/evidencias/"conferencia-*.stderr; do
  if [[ -s $arquivo ]]; then cp "$arquivo" "$a/"; fi
done
printf 'fluxos=%s câmera=%s\n' "$fluxos" "$camera"
if (( camera || fluxos )); then exit 1; fi
jq -es 'length==21 and all(.[];.passou)' "$a/conferencia-fluxos.jsonl"
jq -es 'length==10 and all(.[];.passou)' "$a/conferencia-camera.jsonl"
