#!/usr/bin/bash
set -euo pipefail
logs=/tmp/gude-f96b-provas/log
dest=bancada/f96b/evidencias
roteiros=bancada/f96b/roteiros
etapa=$1
rotulo=$2
shift 2

shopt -s nullglob
for arquivo in "$logs"/"$etapa"-*-"$rotulo".jsonl; do
  nome=${arquivo##*/}
  gzip -n -c "$arquivo" > "$dest/$nome.gz"
done
for arquivo in "$logs"/"$etapa"-*-"$rotulo".err "$logs/$etapa-$rotulo-unidade.err"; do
  if [[ -s $arquivo ]]; then
    cp "$arquivo" "$dest/"
  fi
done
python3 "$roteiros/resumir.py" "$logs" "$etapa" "$rotulo" "$@" > "$dest/$etapa-$rotulo.tsv"
