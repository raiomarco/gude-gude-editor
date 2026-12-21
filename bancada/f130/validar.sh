set -eu
cp visual/base.sha visual/antes.sha
cp capturar.js ensaio.js
export RETER=1 MASCARA=1
bash rodar.sh "$1" || jq -es 'any(.[];.tipo=="prova" and .estados==[])' "dados/$1.jsonl"
