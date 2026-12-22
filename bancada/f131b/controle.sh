set -euo pipefail
git archive 15edcdcf --prefix=anterior/ | tar -xC "$t"
export VERSOES=anterior
bash "$a/matriz.sh"
