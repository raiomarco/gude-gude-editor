set -euo pipefail
t=$1 a=$2
mkdir -p "$a/dados/"{limite,direita}
for nome in preparar contar medir limite imagem clique camada origem bordas direita imagem-direita; do
  grep -q '^OK ' "$t/$nome.log"
  cp "$t/$nome.log" "$a/dados/"
  if [[ $nome = preparar ]]; then sed -i "s/ *$//" "$a/dados/preparar.log"; fi
done
for variante in limite direita; do
  pasta=$t
  if [[ $variante = direita ]]; then pasta=$t/direita; fi
  for arq in "$pasta/"*-w0.jsonl; do
    [[ -e ${arq%.jsonl}.ok ]]
    gzip -nc "$arq" > "$a/dados/$variante/$(basename "$arq").gz"
  done
done
if compgen -G "$t/visual/e/rgba/*.rgba.gz" >/dev/null; then
  git show 921b6424:bancada/f117b/rgba.mjs | sed 's@dados/imagem/rgba/@acervo/@' > "$t/rgba.mjs"
  node "$t/rgba.mjs" "$t/visual/e/rgba"
  cp -r "$t/acervo/." "$a/dados/rgba"
fi
node "$a/conferir.mjs" > "$t/resumo.json"
cp "$t/resumo.json" "$a/dados/"
