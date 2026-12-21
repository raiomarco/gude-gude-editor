set -euo pipefail
raiz=$PWD
cd "$t"
find vinte -type f -name '*.js' | sort | while read -r arquivo; do
 node --check "$arquivo"
 echo "$arquivo"
done > "$a/dados/sintaxe.txt"
node bancada/f140/prova.mjs "$t" vinte > "$a/dados/codigo.txt"
bash "$raiz/bancada/f131/fisica.sh" "$t" "$a" vinte
