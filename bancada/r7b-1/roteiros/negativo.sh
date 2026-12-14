set -eu
cd "$1"
mkdir -p negativo
git -C aud archive 5cd6889 |tar -C negativo -xf -
sed -i 's/empurrar(b, b.corpo.linvel())/empurrar(b, v0 || b.corpo.linvel())/' negativo/fisica.js
if node --no-warnings ref/bancada/conferir.mjs comparar "$PWD/negativo" ref/bancada/referencia-d4de034-v296.json >negativo.log 2>&1; then
  echo "A sonda perdeu o vazamento do vetor do passo" >&2
  exit 1
fi
grep -q 'at Object.depois' negativo.log
sed -e "s|$PWD/||g" negativo.log > e/negativo.log
