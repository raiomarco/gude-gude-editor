#!/usr/bin/bash
set -euo pipefail
origem=$(cd "$(dirname "$0")" && pwd)
pasta=${1:?Informe uma pasta vazia para a bancada}
mkdir -p "$pasta/3d" "$pasta/iframes" "$pasta/roteiros"

git archive 240b787 bancada | tar -x -C "$pasta"
for arquivo in camera.mjs chromium.sh instrumentar.mjs medir.mjs pagina.mjs; do
  git show "9b17200:bancada/3d-atlas/$arquivo" > "$pasta/3d/$arquivo"
done
for arquivo in testar.mjs superficies.mjs; do
  git show "f78a16f:bancada/worker-otimizado/pagina-direta/$arquivo" > "$pasta/iframes/$arquivo"
done

git show "c31d9cb:bancada/otimizado-2.9/roteiros/bancada-r5b.patch" | patch --quiet -d "$pasta" -p1
cp "$pasta/3d/medir.mjs" "$pasta/3d/medir-paralelo.mjs"
git show "c31d9cb:bancada/otimizado-2.9/roteiros/software-paralelo.patch" | patch --quiet -d "$pasta" -p1
for arquivo in bateria.sh chromium.sh resumo.py; do
  git show "c31d9cb:bancada/otimizado-2.9/roteiros/$arquivo" > "$pasta/$arquivo"
done
for raster in b rtx; do
  git show "c31d9cb:bancada/otimizado-2.9/f73-app-$raster.jsonl.gz" | gzip -dc > "$pasta/ref-$raster.jsonl"
done

cp "$origem/roteiros/unidade.sh" "$pasta/unidade.sh"
cp "$origem/roteiros/diagnostico-f78.mjs" "$pasta/3d/diagnostico-f78.mjs"
cp "$origem/roteiros/rodar-provas-imagem.sh" "$pasta/rodar-provas-imagem.sh"
cp "$origem/roteiros/rodar-ganho.sh" "$pasta/rodar-ganho.sh"
cp "$origem/roteiros/analisar_diag.py" "$pasta/roteiros/analisar_diag.py"
cp "$origem/roteiros/checar_prova_img.py" "$pasta/roteiros/checar_prova_img.py"
cp "$origem/roteiros/testar_marco.mjs" "$pasta/roteiros/testar_marco.mjs"

chmod +x "$pasta/chromium.sh" "$pasta/3d/chromium.sh" "$pasta/bancada/rodada-v2.9/navegador.sh" \
  "$pasta/unidade.sh" "$pasta/rodar-provas-imagem.sh" "$pasta/rodar-ganho.sh"
