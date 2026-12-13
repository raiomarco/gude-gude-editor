#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$(git rev-parse --show-toplevel)"
r=$(dirname "$t")/bancada
mkdir -p "$r"
git archive 82588c7 bancada/r6c/roteiros | tar xf - -C "$(dirname "$t")"
git archive 0807e46 bancada/r6c2/roteiros | tar xf - -C "$(dirname "$t")"
sed -i 's@gude-r6c-@gude-f98-@g;s@/tmp/gude-f98-\*@/tmp/gude-f98/*@;s/git archive b340a53/git archive 5299be8/' "$r/r6c/roteiros/preparar-provas.sh"
bash "$r/r6c/roteiros/preparar-provas.sh" "$t" 39f4f3be1c980240afc931c98cd627ae50eac805
python3 -I "$r/r6c2/roteiros/adaptar-r6c2.py" "$t"
