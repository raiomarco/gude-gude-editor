#!/bin/bash
# F142: uma fila da bateria de imagem, dentro de uma unidade systemd (Linux).
# uso: bateria.sh <nome> <pasta de trabalho com v297 cand i21 i21c mut out>
#   systemd-run --user --slice=app-carga.slice --unit=gude-f142img-fila --collect -p MemoryMax=12G --working-directory=$PWD \
#     -E PLAYWRIGHT_CORE=... bancada/f142/bateria.sh tudo ~/.cache/gude-f142img
set -u
fila=$1
w=$2
aqui=$(cd "$(dirname "$0")" && pwd)
carga=~/liderancas/carga.tsv
id="gude-f142img-$$"
registrar() {
  flock -x "$carga.lock" flock -x "$carga" python3 -I - "$carga" "$id" "$1" "F142 imagem, fila $fila" "$$" <<'PY'
import sys, datetime
_, arquivo, id, acao, desc, pid = sys.argv
if acao == "inicio":
    with open(arquivo, "a") as f:
        f.write("\t".join(["gude", id, datetime.datetime.now().astimezone().isoformat(timespec="seconds"), desc, pid]) + "\n")
else:
    with open(arquivo, "r+") as f:
        linhas = [l for l in f if not l.startswith("gude\t" + id + "\t")]
        f.seek(0)
        f.writelines(linhas)
        f.truncate()
PY
}
trap 'registrar fim' EXIT
registrar inicio

rodar() { # <saida> <base> <cand> <rotulo> <raster> <dpr> [extras]
  local saida=$1 base=$2 cand=$3 rotulo=$4 raster=$5 dpr=$6
  shift 6
  echo "== $(date +%T) $rotulo $raster DPR $dpr"
  if [ "$raster" = gpu ]; then
    VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json xvfb-run -a -s "-screen 0 2800x1800x24 -nolisten tcp" \
      node "$aqui/imagem.mjs" "$w/$base" "$w/$cand" "$w/out/$saida" --rotulo "$rotulo" --raster gpu --dpr "$dpr" --rgba "$w/out/rgba" "$@"
  else
    node "$aqui/imagem.mjs" "$w/$base" "$w/$cand" "$w/out/$saida" --rotulo "$rotulo" --raster software --dpr "$dpr" --rgba "$w/out/rgba" "$@"
  fi
}

# fila única: um navegador por vez (com a máquina acima de load1 20 não há paralelo); em ordem de prioridade
rodar controle-sem-giro.jsonl v297 mut/sem-giro mutante-sem-giro software 1 --tomadas 1
rodar controle-sem-x.jsonl v297 mut/sem-x mutante-sem-x software 1 --tomadas 1 --custos 2
rodar controle-eixo-x.jsonl v297 mut/sem-x mutante-sem-x software 1 --tomadas 1 --casos um-eixo
rodar controle-eixo-y.jsonl v297 mut/sem-y mutante-sem-y software 1 --tomadas 1 --casos um-eixo
rodar sw1.jsonl v297 cand v2.97 software 1
rodar gpu2.jsonl v297 cand v2.97 gpu 2
rodar sw1-21.jsonl i21 i21c 21PRs software 1
rodar gpu2-21.jsonl i21 i21c 21PRs gpu 2
rodar sw2.jsonl v297 cand v2.97 software 2
rodar gpu1.jsonl v297 cand v2.97 gpu 1
rodar sw2-21.jsonl i21 i21c 21PRs software 2
rodar gpu1-21.jsonl i21 i21c 21PRs gpu 1
echo "== $(date +%T) fila $fila terminou"
