#!/bin/bash
set -eu
raiz=$(git rev-parse --show-toplevel)
cd "$raiz"
f=bancada/f139
out="$f/resultados"
mkdir -p "$out"

xvfb() {
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$@"
}

bash "$f/mescla.sh" "${CANDIDATA:-v297/checkpoint-filas}" | tee "$out/mescla.txt"
bash "$f/carga.sh" posicoes "F139 posicoes Object.is + adversariais" \
  node "$f/posicoes.mjs" "${BASE_DIR:?}" "${IMPL_DIR:?}" | tee "$out/posicoes.txt"
bash "$f/carga.sh" fisica "F139 fisica 57/57 + 22 pistas 1000x3600 checkpoint" bash -c "
  set -eu
  bash '$f/fisica.sh' '${IMPL_DIR}' | tee '$out/fisica.txt'
  node '$f/corrida-checkpoint.mjs' '${BASE_DIR}' '${IMPL_DIR}' | tee '$out/corrida-checkpoint.tsv'
"
for arq in imagem-software.jsonl imagem-rtx.jsonl ganho-sem-worker.jsonl ganho-com-worker.jsonl; do
  test ! -e "$out/$arq" || { echo "Remova $out/$arq antes de rodar uma nova série" >&2; exit 1; }
done
bash "$f/carga.sh" img-sw "F139 imagem 2D/3D checkpoint software DPR 1 x5" \
  xvfb node "$f/navegador.mjs" imagem "$out/imagem-software.jsonl" software "${CANDIDATA:-v297/checkpoint-filas}"
bash "$f/carga.sh" img-rtx "F139 imagem 2D/3D checkpoint RTX DPR 1 x5" \
  xvfb node "$f/navegador.mjs" imagem "$out/imagem-rtx.jsonl" rtx "${CANDIDATA:-v297/checkpoint-filas}"
node "$f/resumo.mjs" imagem "$out/imagem-software.jsonl" "$out/imagem-rtx.jsonl" | tee "$out/resumo-imagem.tsv"

bash "$f/carga.sh" ganho-sw "F139 ganho 7 trios A/B/A' sem Worker" \
  xvfb node "$f/navegador.mjs" ganho "$out/ganho-sem-worker.jsonl" sem-worker "${CANDIDATA:-v297/checkpoint-filas}"
bash "$f/carga.sh" ganho-wk "F139 ganho 7 trios A/B/A' com Worker" \
  xvfb node "$f/navegador.mjs" ganho "$out/ganho-com-worker.jsonl" com-worker "${CANDIDATA:-v297/checkpoint-filas}"
node "$f/resumo.mjs" ganho "$out/ganho-sem-worker.jsonl" "$out/ganho-com-worker.jsonl" | tee "$out/resumo-ganho.tsv"
