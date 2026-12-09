#!/usr/bin/bash
set -euo pipefail
roteiros=$(cd "$(dirname "$0")" && pwd)
pasta=${1:?Informe uma pasta vazia em /tmp/gude-f85.}
preparo="$roteiros/../../f84-queda-tremor/roteiros/preparar.sh"
if [[ ! -f $preparo ]]; then
  mkdir -p "$pasta/f84"
  git archive e5abb76 bancada/f84-queda-tremor | tar -x -C "$pasta/f84"
  preparo="$pasta/f84/bancada/f84-queda-tremor/roteiros/preparar.sh"
fi
bash "$preparo" "$pasta"
prova="$pasta/prova"
sed 's/gude-f84-/gude-f85-/g; s/F84 %s/F85 %s/' \
  "$prova/f81/unidade-f84.sh" > "$prova/f81/unidade-f85.sh"
sed 's/gude-f84-/gude-f85-/g; s/F84_MAX_SEC/F85_MAX_SEC/g; s/unidade-f84/unidade-f85/g' \
  "$prova/lancar-f84.sh" > "$prova/lancar-f85.sh"
chmod +x "$prova/lancar-f85.sh" "$prova/f81/unidade-f85.sh"
for arquivo in "$roteiros/"*.sh "$roteiros/"*.mjs; do
  if [[ ${arquivo##*/} != preparar.sh ]]; then cp "$arquivo" "$prova/"; fi
done
git show e5abb76:bancada/f84-queda-tremor/evidencias/extra-rtx-w0-2.jsonl.gz |
  gzip -dc > "$pasta/ref-extra-rtx-2.jsonl"
node "$prova/preparar-bissect-f85.mjs" "$prova/f81/3d"
node "$prova/preparar-camera-f85.mjs" "$prova/f81/3d"
