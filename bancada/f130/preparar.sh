# Na raiz do fork, com os objetos das auditorias acessíveis.
set -euo pipefail
t=/tmp/gude-f130
mkdir "$t"
git archive 1b018d5e2dddd39b05c510acaa9037b3bd7f4616 bancada/f128 | tar -xC "$t"
cp -r "$t/bancada/f128" "$t/a"
sed 's@gude-f128@gude-f130@; /^mkdir "\$t"$/d; /^cp -r bancada/d' "$t/a/preparar.sh" > "$t/prep.sh"
bash "$t/prep.sh"
cp -rL "$t/visual/f" "$t/visual/orig"
sed -i s/gude-f128/gude-f130/g "$t/visual/r/perfil.sh"
cp bancada/f130/*.{js,mjs,sh,gz} "$t/"
bash bancada/f130/unidade.sh chrome bash a/navegador.sh
