set -euo pipefail
t=$1 a=$2
mkdir -p "$t/fracionaria"
for p in rtx software; do for d in 1 2; do
  [[ $(cat "$t/$p-$d-2-w0.ok") == 3 ]]
  mv "$t/$p-$d-2-w0."* "$t/fracionaria/"
done; done
mv "$t/visual/e/rgba" "$t/fracionaria/rgba"
python3 -I "$a/alinhada.py" "$t" "$a"
F119_ALINHADA=1 bash "$a/imagem.sh" "$t" "$a" 0 queda '2 9'
