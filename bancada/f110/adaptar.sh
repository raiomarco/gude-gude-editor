set -euo pipefail
t=$1
sed -e 's/gude-r8b2/gude-f110/g' -e 's/R8b-2/F110/g' "$t/r/carga.sh" > "$t/carga.sh"
sed -e 's/gude-r8b2/gude-f110/g' -e 's/for id in base .*/for id in base; do/' "$t/r/perfil.sh" > "$t/perfil.sh"
python3 -I "$t/aud/bancada/f110/adaptar.py" "$t"
node --check "$t/r5/provar.mjs"
