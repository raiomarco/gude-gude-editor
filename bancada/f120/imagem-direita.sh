set -euo pipefail
t=$1 a=$2
mkdir -p "$t/direita"
sed 's/v297\/sombras-limite/v297\/sombras-direita/g;s@"$t/$nome@"$t/direita/$nome@g' "$a/imagem.sh" > "$t/imagem-direita.sh"
bash "$t/imagem-direita.sh" "$t" "$a"
