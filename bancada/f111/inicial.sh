set -euo pipefail
cd "$1"
bash r/transporte.sh "$1"
node r/montagem.mjs "$1" 14 > e/montagem.jsonl
bash r/completar.sh "$1"
