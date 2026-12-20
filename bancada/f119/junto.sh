set -euo pipefail
t=$1 a=$2
# Mesma tarefa JS para preparar as sombras e desenhar, como na entrada A23.
export F119_JUNTO=1
bash "$a/tempo.sh" "$t" "$a"
