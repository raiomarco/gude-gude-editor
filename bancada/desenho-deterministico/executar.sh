#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
: "${F40_TEMP:?Informe F40_TEMP com um diretório temporário gravável}"
mkdir -p "$F40_TEMP"/{bancada/pc-fraco,versoes}
F40_TEMP=$(realpath "$F40_TEMP")
if [[ -e "$F40_TEMP/versoes/base" ]]; then
  printf 'Use um diretório temporário novo: %s\n' "$F40_TEMP" >&2
  exit 2
fi
frente=${F40_FRENTE:-f40}
chave="gude-$frente-$1-$$"
fila=~/liderancas/carga.tsv
(
  flock -x 9
  printf 'gude\t%s\t%s\t%s Chromium 4–11, Node 2, PID %s\n' "$chave" "$(date -u -Is)" "${frente^^}" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  (
    flock -x 9
    awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"
    mv "$fila.$chave" "$fila"
  ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

git show 4a8b7bd:bancada/pc-fraco/chromium.sh |
  sed "s/gude-f34-/${chave}-/" > "$F40_TEMP/bancada/pc-fraco/chromium.sh"
chmod +x "$F40_TEMP/bancada/pc-fraco/chromium.sh"
cp "$aqui/quadros.mjs" "$F40_TEMP/bancada/quadros.mjs"
git archive 96ccda2 bancada/queda bancada/pistas-teste bancada/pistas-estresse/tudo-caro.json | tar -x -C "$F40_TEMP"

base=$1
modo=$2
perfil=$3
shift 3
case "$base" in
  v27) ref=0741412 ;;
  opt) ref=96ccda2 ;;
  *) ref=$base ;;
esac
base_sha=$(git rev-parse --verify "$ref^{commit}")
montar() {
  local nome=$1
  shift
  mkdir -p "$F40_TEMP/versoes/$nome"
  git archive "$base_sha" | tar -x -C "$F40_TEMP/versoes/$nome"
  for patch in "$@"; do (cd "$F40_TEMP/versoes/$nome" && git apply "$patch"); done
}
montar base
montar aa
alvos=()
if [[ ${F40_SO_AA:-0} = 1 ]]; then
  if [[ $# -ne 0 ]]; then
    printf 'F40_SO_AA=1 não aceita patches\n' >&2
    exit 2
  fi
elif [[ $# -eq 0 ]]; then
  patches="$aqui/../3d-software/f38/patches"
  for alvo in descarte sombra mascara; do
    montar "$alvo" "$patches/$base-$alvo.patch"
    alvos+=("$alvo")
  done
  montar juntos "$patches/$base-descarte.patch" "$patches/$base-sombra.patch"
  # Os dois patches mexem na mesma vizinhança em liberarDesenho.
  sed '/^   d\.liberado = true;$/a\   d.sombraDaPlataforma?.imagem?.close();' "$patches/$base-mascara.patch" |
    (cd "$F40_TEMP/versoes/juntos" && git apply --recount)
  alvos+=(juntos)
else
  for patch in "$@"; do
    alvo="patch-${#alvos[@]}"
    montar "$alvo" "$(realpath "$patch")"
    alvos+=("$alvo")
  done
fi

export F40_TEMP F34_TEMP="$F40_TEMP" F40_SCOPE="$chave" F40_BASE="$base_sha"
case "$modo" in
  janela) xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$aqui/medir.mjs" "$modo" "$perfil" "${alvos[@]}" ;;
  headless) taskset -c 2 node "$aqui/medir.mjs" "$modo" "$perfil" "${alvos[@]}" ;;
  *) printf 'Modo desconhecido: %s\n' "$modo" >&2; exit 2 ;;
esac
