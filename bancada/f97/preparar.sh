set -euo pipefail
t=/tmp/gude-f97-run
cd "$(cat "$t/repo")"
mkdir -p "$t"/{bancada295,f85}
git archive 6b8e269 bancada | tar -xf - -C "$t/bancada295"
git archive 3219795 bancada/r6a/README.md | tar -xf - -C "$t/refs"
git archive 5a25273d5c31c7b8c173668b3f23854629f1218c bancada/r6b1/roteiros | tar -xf - -C "$t/refs"
git archive 8f2ebea bancada/r6b2/roteiros | tar -xf - -C "$t/refs"
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar -xf - -C "$t/f85"
bash "$t/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$t/f85"
python3 -I "$t/refs/bancada/r6b2/roteiros/preparar-imagem.py" "$t"
python3 -I "$t/r6b3/preparar-imagem.py" "$t"
