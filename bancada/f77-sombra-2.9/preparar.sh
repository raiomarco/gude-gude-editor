#!/usr/bin/bash
set -euo pipefail

destino=${1:?Informe um diretório temporário existente}
harness=bancada/3d-perfil-2

mkdir -p "$destino/bancada-2.9"
git archive afd9089 "$harness"/{camera.mjs,chromium.sh,executar.sh,instrumentar.mjs,medir.mjs,pagina.mjs,resumir.py} |
  tar -x -C "$destino"
git archive bancada-2.9 bancada | tar -x -C "$destino/bancada-2.9"
git show origin/spike/sombra-plataforma:bancada/sombra-plataforma/resumir-cortes.py > "$destino/resumir-cortes.py"
git show origin/spike/sombra-plataforma:bancada/sombra-plataforma/prova-camada.patch > "$destino/prova-camada.patch"

sed -i \
  -e 's/const base = "3d3cd1d", v27 = "0741412";/const base = "0fb1ad8", v27 = "a174470";/' \
  -e 's/ler(base, "bancada\/" + nome);/ler(arquivo === "queda\/queda.mjs" ? "3d3cd1d" : "bancada-2.9", "bancada\/" + nome);/' \
  "$destino/$harness/medir.mjs"

sed -i \
  -e 's/gude-f75-/gude-f77-/' \
  -e 's/F75 %s/F77 %s/' \
  "$destino/$harness/executar.sh"

python3 -I - "$destino/$harness/executar.sh" <<'PY'
import pathlib, sys
p = pathlib.Path(sys.argv[1])
txt = p.read_text(encoding="utf-8")
antigo = """if [[ $modo == fisica ]]; then
  ref=${1:?Informe o commit presente neste checkout}
  [[ $(git rev-parse "$ref") == "$(git rev-parse HEAD)" ]]
  for sufixo in '' -extra -estresse -queda; do
    taskset -c 28 node bancada/conferir.mjs comparar "$PWD" "bancada/referencia-d2f2987$sufixo.json"
  done
  exit
fi"""
novo = """if [[ $modo == fisica ]]; then
  ref=${1:?Informe o commit a conferir}
  arvore="$TMPDIR/fisica-tree-$$"
  mkdir -p "$arvore"
  trap 'rm -rf "$arvore"; limpar 9>"$fila.lock"' EXIT
  git archive "$ref" | tar -x -C "$arvore"
  for sufixo in '' -extra -estresse -queda -botao-e-porta; do
    taskset -c 18 node "$TMPDIR/bancada-2.9/bancada/conferir.mjs" comparar "$arvore" "$TMPDIR/bancada-2.9/bancada/referencia-a174470$sufixo.json"
  done
  exit
fi"""
assert antigo in txt
p.write_text(txt.replace(antigo, novo, 1), encoding="utf-8")
PY

for raster in b rtx; do
  git show "origin/aud/otimizado-2.9:bancada/otimizado-2.9/f73-app-$raster.jsonl.gz" |
    gzip -dc > "$destino/ref-$raster.jsonl"
done
