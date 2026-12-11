#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
dest=bancada/f96/evidencias
roteiros=bancada/f96/roteiros
etapa=$1
case "$etapa" in
  fisica)
    for lado in preload-otim grade grade-fina grade-otim; do
      cat "$p"/phys/"$lado"-referencia-*.log > "$dest/fisica-$lado.log"
      awk -v ref="$lado" '/^IGUAL /{n++} /^OK: /{ok++} END {printf "%s %d/44 (%d conferidores)\n", ref, n, ok; exit !(n==44 && ok==44)}' "$dest/fisica-$lado.log"
    done
    ;;
  pixels|tempos)
    cp "$p"/{abertura.mjs,rodar-abertura.sh,resumir.py,chromium.sh,renderer.mjs} "$roteiros/"
    python3 "$p/resumir.py" "$p/log" "$etapa" | tee "$dest/abertura-$etapa.tsv"
    for raster in rtx software; do
      gzip -c "$p/log/abertura-$etapa-$raster.jsonl" > "$dest/abertura-$etapa-$raster.jsonl.gz"
    done
    ;;
  memoria|limite)
    cp "$p"/{grade.mjs,rodar-grade.sh,resumir.py} "$roteiros/"
    python3 "$p/resumir.py" "$p/log" "$etapa" | tee "$dest/grade-$etapa.tsv"
    cp "$p/log/grade-$etapa.jsonl" "$dest/"
    ;;
  checkpoints)
    jq -es 'length == 56 and all(.[]; .passos == 300 and .quantas == 30)' "$p/log/checkpoints.jsonl"
    cp "$p/log"/{checkpoints-catalogo.jsonl,checkpoints.jsonl} "$dest/"
    ;;
  recomecar)
    jq -es 'length == 132 and all(.[]; .repeticoes == 20 and .passos == 300)' "$p/log/recomecar.jsonl"
    cp "$p/log/recomecar.jsonl" "$dest/"
    ;;
  cortes|r5)
    revisao=$2
    cp "$p/validar-imagem.py" "$roteiros/"
    python3 "$p/validar-imagem.py" "$p/log" "$etapa" "-$revisao" | tee "$dest/$etapa-$revisao.txt"
    for arquivo in "$p"/log/"$etapa"-*-"$revisao".jsonl; do
      nome=${arquivo##*/}
      gzip -c "$arquivo" > "$dest/$nome.gz"
    done
    ;;
  f73)
    python3 "$p/conferir-oficial.py" "$p" | tee "$dest/f73.txt"
    for arquivo in "$p"/log/f73-*.jsonl; do
      nome=${arquivo##*/}
      gzip -c "$arquivo" > "$dest/$nome.gz"
    done
    ;;
  *) exit 64 ;;
esac
"$p/publicar-prova.sh" "F96: publicar prova de $etapa ${2:-}" bancada/f96
