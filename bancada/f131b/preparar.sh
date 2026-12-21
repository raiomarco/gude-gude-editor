set -euo pipefail
t=/tmp/gude-f131
mkdir -p "$t/b"
bash bancada/f131b/mesclar.sh > "$t/b/mesclas.tsv"
cmp "$t/b/mesclas.tsv" bancada/f131b/dados/mesclas.tsv
git archive $(tail -1 "$t/b/mesclas.tsv"|cut -f5) --prefix=vinte/|tar -xC "$t"
git archive 2f7e1a89 --prefix=recorte/|tar -xC "$t"
git archive e28288eb bancada/f138/{pagina.mjs,provar.mjs,chromium.sh}|tar -xC "$t"
git archive f652bc8a bancada/f140/prova.mjs|tar -xC "$t"
