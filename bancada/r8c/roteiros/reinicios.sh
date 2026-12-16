set -euo pipefail
cd "$1"
node gerar-pista-v295.mjs "$PWD"
node catalogo.mjs > dados/catalogo.log
node recuo-worker.mjs > dados/recuos.log
bash recomecar.sh "$PWD"
