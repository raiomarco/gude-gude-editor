#!/usr/bin/bash
# Na raiz do Git da auditoria, com /tmp/gude-f128 livre.
set -euo pipefail
t=/tmp/gude-f128
v=$t/visual
mkdir "$t"
mkdir "$t"/{tmp,dados}
cp -r bancada/f128 "$t/a"
git archive 527aba79:bancada/f123 dados/rgba |tar -xC "$t/a"
mkdir "$t/pistas"
cand=4161c8005daf54f7a3228f0c0b9a4f2de22f3c48
arvore=$(git merge-tree --write-tree "$cand" 7bf25bc)
[[ $arvore == cd135f43e9e45785cb85df73539efee9db18342f ]]
git archive d0b95ec --prefix=base/ | tar -xC "$t"
git archive "$cand" --prefix=antes/ | tar -xC "$t"
git archive "$arvore" --prefix=worker/ | tar -xC "$t"
git archive 7bf25bc --prefix=baseworker/ | tar -xC "$t"
git archive 39535c1 bancada | tar -xC "$t"
cp "$t"/bancada/pistas-{teste,estresse}/*.json "$t/pistas/"
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t"
git archive 4b6a906 bancada/f111 | tar -xC "$t"
git show cc29dde0:bancada/f109b/porteira.mjs > "$t/porteira.mjs"
sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/preparar.sh"
bash "$t/preparar.sh" "$v"
python3 -I "$t/bancada/r8c/roteiros/visual.py" "$v"
node "$t/porteira.mjs" "$v"
echo "$cand" > "$v/antes.sha"
echo "$arvore" > "$v/antes.worker"
python3 -I "$t/a/adaptar.py" "$v"
