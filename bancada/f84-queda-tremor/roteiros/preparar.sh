#!/usr/bin/bash
set -euo pipefail
roteiros=$(cd "$(dirname "$0")" && pwd)
pasta=${1:?Informe uma pasta vazia em /tmp/gude-f84.}
mkdir -p "$pasta/aud"
git archive origin/aud/f83-abertura-arrasto bancada/f83-abertura-arrasto/roteiros | tar -x -C "$pasta/aud"
git archive origin/aud/f82-arrasto-editor bancada/f82-arrasto-editor/roteiros | tar -x -C "$pasta/aud"
bash "$pasta/aud/bancada/f83-abertura-arrasto/roteiros/preparar.sh" "$pasta/prova"
prova="$pasta/prova"
sed 's/gude-f83-/gude-f84-/g; s/F83 %s/F84 %s/' "$prova/f81/unidade-f83.sh" > "$prova/f81/unidade-f84.sh"
sed 's/gude-f83-/gude-f84-/g; s/F83_MAX_SEC/F84_MAX_SEC/g; s/unidade-f83/unidade-f84/g' "$prova/lancar-f83.sh" > "$prova/lancar-f84.sh"
chmod +x "$prova/lancar-f84.sh" "$prova/f81/unidade-f84.sh"
cp "$roteiros/"*.mjs "$prova/"
for arquivo in "$roteiros/"*.sh; do
  if [[ ${arquivo##*/} != preparar.sh ]]; then cp "$arquivo" "$prova/"; fi
done
while IFS=$'\t' read -r ideia sha; do
  printf '%s\n' "$sha" > "$pasta/$ideia.sha"
done < "$roteiros/../prototipos/revisoes.tsv"
node "$prova/f79-tremor.mjs" "$prova/f81/f79/pagina.mjs"
node "$prova/preparar-extra.mjs" "$prova/f81/3d"
node "$prova/preparar-pagina.mjs" "$prova/f81"
node "$prova/preparar-conferencia.mjs" "$prova"
sed -i 's/for dpr in 1 2; do/for dpr in ${F84_R5_DPRS:-1 2}; do/' "$prova/f81/rodar-f81.sh"
sed -i '/^export F45_SMOKE=0/a\sufixo=${F84_PAGINA_SUFIXO:-}' "$prova/f81/rodar-pagina.sh"
sed -i 's/iframes-\$perfil.jsonl/iframes-$perfil$sufixo.jsonl/g; s/pagina-\$perfil.log/pagina-$perfil$sufixo.log/g' "$prova/f81/rodar-pagina.sh"
mkdir -p "$prova/f81/referencias-r5"
for dpr in 1 2; do
  git show "origin/aud/f83-abertura-arrasto:bancada/f83-abertura-arrasto/evidencias/r5-rtx-$dpr.jsonl.gz" |
    gzip -dc > "$prova/f81/referencias-r5/rtx-$dpr.jsonl"
  git show "origin/aud/f82-arrasto-editor:bancada/f82-arrasto-editor/evidencias/adiar/r5-b-$dpr.jsonl.gz" |
    gzip -dc > "$prova/f81/referencias-r5/software-$dpr.jsonl"
done
git show origin/aud/f83-abertura-arrasto:bancada/f83-abertura-arrasto/evidencias/r5-b-2-restante.jsonl.gz |
  gzip -dc >> "$prova/f81/referencias-r5/software-2.jsonl"
node "$prova/preparar-r5.mjs" "$prova/f81"
node "$prova/preparar-ordem-pagina.mjs" "$prova/f81"
