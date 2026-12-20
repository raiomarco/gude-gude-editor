set -euo pipefail
t=$1 a=$2
mkdir -p "$a/dados/"{fracionaria,final} "$t/arquivo"
for arq in "$t/fracionaria/"*.jsonl; do gzip -nc "$arq" > "$a/dados/fracionaria/$(basename "$arq").gz"; done
for arq in "$t/"*.jsonl; do gzip -nc "$arq" > "$a/dados/final/$(basename "$arq").gz"; done
find "$t/fracionaria/rgba" "$t/visual/e/rgba" -name '*.rgba.gz' -exec cp -t "$t/arquivo" {} +
git show 921b6424:bancada/f117b/rgba.mjs | sed 's@dados/imagem/rgba/@acervo/@' > "$t/rgba.mjs"
node "$t/rgba.mjs" "$t/arquivo"
cp -r "$t/acervo" "$a/dados/rgba"
cp "$t"/{geometria,tempo,junto}.log "$a/dados/"
node "$a/conferir.mjs" > "$t/resumo.json"
cp "$t/resumo.json" "$a/dados/"
