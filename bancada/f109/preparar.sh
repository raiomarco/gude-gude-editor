#!/usr/bin/bash
set -eu
t=$1
cd "$t/base"
git archive 82588c7 bancada/r6c/roteiros | tar -xf - -C "$t"
git archive 0807e46 bancada/r6c2/roteiros | tar -xf - -C "$t"
git archive 31787f3 bancada/f98c/{fotografar.py,capturar.mjs,repetir.mjs} | tar -xf - -C "$t"
sed -i 's@gude-r6c-\*@gude-f109/prova@' "$t/bancada/r6c/roteiros/preparar-provas.sh"
bash "$t/bancada/r6c/roteiros/preparar-provas.sh" "$t/prova" 4f28b36
python3 -I "$t/bancada/r6c2/roteiros/adaptar-r6c2.py" "$t/prova"
python3 -I "$t/bancada/f98c/fotografar.py" "$t/prova"
f="$t/aud/bancada/f109"
cp "$t/bancada/f98c/capturar.mjs" "$f/"
python3 -I "$f/adaptar.py" "$t/prova"
for w in 0 1; do
  if ((w)); then base=97eb88f; else base=b340a53; fi
  {
    printf 'base %s\n' "$(git rev-parse "$base")"
    awk -v w="$w" '$3=="17:97eb88f"{print $1,w?$5:$2}' "$f/dados/mesclas.tsv"
  } | jq -Rn '[inputs | split(" ") | {(.[0]):.[1]}] | add' > "$t/w$w.json"
  for sha in $(jq -r '.[]' "$t/w$w.json"); do
    pasta="$t/prova/checkpoints/$sha"
    mkdir -p "$pasta"
    git archive "$sha" | tar -xf - -C "$pasta"
  done
done
for dir in oficial/3d cortes/f85-exec/prova/f81/3d oficial/bancada/rodada-v2.9; do
  git show e4d1667:bancada/r6b3/roteiros/cortes.mjs > "$t/prova/$dir/cortes.mjs"
done
python3 -I "$f/worker.py" "$t/prova"
python3 -I "$f/registrar.py" "$t/prova"
