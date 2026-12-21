set -eu
echo 4161c8005daf54f7a3228f0c0b9a4f2de22f3c48 > visual/antes.sha
cp "$1.js" ensaio.js
bash rodar.sh "$1" || jq -es 'any(.[];.tipo=="prova" and .estados==[])' "dados/$1.jsonl"
