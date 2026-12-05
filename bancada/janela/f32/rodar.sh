#!/usr/bin/bash
set -euo pipefail

if [[ $# != 4 || ! $1 =~ ^(medir|controle|pixels|fisica)$ ]]; then
  printf 'Uso: %s medir|controle|pixels|fisica DIRETÓRIO REF_PISO REF_JUNTOS\n' "$0" >&2
  exit 2
fi
modo=$1
if [[ $modo != fisica ]]; then
  : "${PLAYWRIGHT_MODULE:?Aponte para o módulo Playwright instalado}"
fi
mkdir -p "$2"
saida=$(realpath "$2")
piso=$(git rev-parse --verify "$3^{commit}")
juntos=$(git rev-parse --verify "$4^{commit}")
cd "$(git rev-parse --show-toplevel)"
scripts="$PWD/bancada/janela/f32"
if [[ -e "$saida/bancada-27" ]]; then
  printf 'Escolha um diretório novo para a saída.\n' >&2
  exit 2
fi
mkdir "$saida/bancada-27"
git archive d7d9966 bancada | tar -x -C "$saida/bancada-27"
git show 4b13b147:bancada/queda/cadencia-sombra.mjs > "$saida/cadencia.mjs"
patch -s -d "$saida" -p1 < "$scripts/cadencia.patch"

carga="$HOME/liderancas/carga.tsv"
registro="gude-f32-$$"
trap 'flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"' EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tF32 %s: Chromium 4–11, Node 2\t20\t%s' "$registro" "$(TZ=America/Maceio date --iso-8601=seconds)" "$modo" "$$")"

export CHROMIUM="$scripts/chromium.sh" PLAYWRIGHT="${PLAYWRIGHT_MODULE:-}" GUDE_BANCADA="$saida/bancada-27"
node_f32=(taskset -c 2 node)
cadencia=( "${node_f32[@]}" "$saida/cadencia.mjs" --base 0741412 --candidata "$piso" --juntos "$juntos"
  --pistas cima4,tudo-caro --quadros 180 )

if [[ $modo == medir || $modo == controle ]]; then
  export GUDE_JANELA=1
  casos=(queda normal)
  filtro=()
  if [[ $modo == controle ]]; then
    casos=(normal)
    filtro=(--casos "${GUDE_CASOS:?Informe o filtro de pistas e vistas do controle}")
  fi
  for caso in "${casos[@]}"; do
    op=()
    if [[ $caso == normal ]]; then op=(--semQueda); fi
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
      "${cadencia[@]}" --bolinhas 1000 --repeticoes 3 --lados base,rampa-v27,candidata,juntos \
      --saida "$saida/$caso.jsonl" "${filtro[@]}" "${op[@]}"
  done
  exit
fi

bancada="$GUDE_BANCADA/bancada"
if [[ $modo == fisica ]]; then
  # Os módulos de física são idênticos nas quatro revisões.
  mkdir "$saida/candidata"
  git archive "$piso" | tar -x -C "$saida/candidata"
  for tipo in -queda '' -extra -estresse; do
    printf '\nreferencia-d2f2987%s.json\n' "$tipo" >> "$saida/fisica.log"
    "${node_f32[@]}" "$bancada/conferir.mjs" comparar "$saida/candidata" \
      "$bancada/referencia-d2f2987$tipo.json" >> "$saida/fisica.log" 2>&1
  done
  exit
fi

export GUDE_JANELA=0
falhas=0
for lado in candidata juntos; do
  ref=$piso
  if [[ $lado == juntos ]]; then ref=$juntos; fi
  mkdir "$saida/$lado"
  git archive "$ref" | tar -x -C "$saida/$lado"
  "${node_f32[@]}" "$bancada/queda/pixels.mjs" comparar "$saida/$lado" \
    "$bancada/referencia-0741412-queda-pixels.json" > "$saida/f21-$lado.log" 2>&1 || falhas=1
  for caso in queda normal; do
    op=()
    if [[ $caso == normal ]]; then op=(--semQueda); fi
    "${cadencia[@]}" --prova --janelas --trilha --orcamentoVariavel --cameraFracionaria --dpr 1,2 \
      --bolinhas 1000 --repeticoes 1 --comparar "base,$lado" \
      --saida "$saida/pixels-$caso-$lado.jsonl" "${op[@]}" || falhas=1
  done
done
exit "$falhas"
