#!/bin/bash
set -eu
raiz=$(cd "$(dirname "$0")/../.." && pwd)
base=${1:?Uso: rodar.sh <baseDir> <candADir> <candABDir>}
candA=${2:?Uso: rodar.sh <baseDir> <candADir> <candABDir>}
candAB=${3:?Uso: rodar.sh <baseDir> <candADir> <candABDir>}
dados="$raiz/bancada/f138/dados"
mkdir -p "$dados"
export VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json

echo "== Mescla (16 ramos origin/pr/*) =="
bash "$raiz/bancada/f138/mescla.sh" v297/quadro-recorte | tee "$dados/mescla-fisica.log"

echo "== Física (57 casos referencia-d0b95ec*) =="
systemd-run --user --unit=gude-f138-fisica --collect --wait --pipe \
  "$raiz/bancada/f138/carga.sh" fisica "F138 fisica 57/57" \
  bash "$raiz/bancada/f138/fisica.sh" "$candAB" | tee -a "$dados/mescla-fisica.log"

echo "== Imagem (5 tomadas x software/rtx x DPR 1/2) =="
systemd-run --user --unit=gude-f138-imagem --collect --wait --pipe \
  "$raiz/bancada/f138/carga.sh" imagem "F138 imagem 5 tomadas" \
  xvfb-run -a -s "-screen 0 2800x1800x24 -nolisten tcp" \
  node "$raiz/bancada/f138/provar.mjs" imagem "$base" "$candAB" --perfil=software,rtx --dpr=1,2 --takes=5 --out="$dados/imagem.jsonl"

echo "== Ganho (a): 7 trios RTX DPR 1 =="
systemd-run --user --unit=gude-f138-ganho-a --collect --wait --pipe \
  "$raiz/bancada/f138/carga.sh" ganho-a "F138 ganho (a) 7 trios" \
  xvfb-run -a -s "-screen 0 2800x1800x24 -nolisten tcp" \
  node "$raiz/bancada/f138/provar.mjs" ganho "$base" "$candA" --perfil=rtx --dpr=1 --trios=7 --tag=a --out="$dados/ganho-a.jsonl"

echo "== Ganho (a)+(b): 7 trios RTX DPR 1 =="
systemd-run --user --unit=gude-f138-ganho-ab --collect --wait --pipe \
  "$raiz/bancada/f138/carga.sh" ganho-ab "F138 ganho (a)+(b) 7 trios" \
  xvfb-run -a -s "-screen 0 2800x1800x24 -nolisten tcp" \
  node "$raiz/bancada/f138/provar.mjs" ganho "$base" "$candAB" --perfil=rtx --dpr=1 --trios=7 --tag=ab --out="$dados/ganho-ab.jsonl"
