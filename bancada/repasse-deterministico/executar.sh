#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
f40="$aqui/../desenho-deterministico/executar.sh"
: "${F43_TEMP:?Informe a pasta temporária da F43}"
mkdir -p "$F43_TEMP"/{patches,dados,tmp}
export TMPDIR="$F43_TEMP/tmp"
patches="$F43_TEMP/patches"
for item in '42cdef8 canhoes' 'be5f182 postes' '74ed33f queda'; do
  read -r sha nome <<< "$item"
  git diff "$sha^" "$sha" -- desenho.js > "$patches/$nome.patch"
done
git show 7701b60:bancada/ritmo-ladrilhos/descarte.patch > "$patches/ladrilhos.patch"

rodar() {
  local base=$1 perfil=$2 taxa=$3 dpr=$4 cena=$5 pista=$6 n=$7 vista=$8 prova=$9
  local quadros pasta dado leitura=pixel
  case "$cena" in a8) quadros=30;; f35) quadros=41;; esac
  if [[ $prova == 1 ]]; then leitura=nenhum; fi
  pasta=$(mktemp -d "$F43_TEMP/ensaio.XXXXXX")
  dado="$F43_TEMP/dados/$base-$perfil-$taxa-$dpr-$cena-$pista-$vista-$prova.jsonl"
  local -a variantes
  if [[ $cena == f35 ]]; then
    variantes=("$patches/ladrilhos.patch")
  elif [[ $base == v27 ]]; then
    variantes=("$aqui/portes/"{canhoes,postes,queda}.patch)
  else
    variantes=("$patches/"{canhoes,postes,queda}.patch)
  fi
  if [[ -f $dado ]]; then
    return
  fi
  F40_TEMP="$pasta" F40_FRENTE=f43 F40_CENA="$cena" F40_VISTA="$vista" F40_PISTA="$pista" F40_BOLINHAS="$n" \
    F40_FLUSH="$leitura" F40_PROVA="$prova" F40_QUADROS="$quadros" F40_PAREAMENTO=quadro F40_REPLAYS=3 F40_CONTROLES=2 \
    F40_CPU_RENDERIZADOR="${F43_CPU_RENDERIZADOR:-6}" F40_DPR="$dpr" F40_TAXA="$taxa" F40_PARES="${F43_PARES:-5}" \
    "$f40" "$base" janela "$perfil" "${variantes[@]}" > "$dado.parcial"
  mv "$dado.parcial" "$dado"
}

editor() {
  local modo=$1 perfil=$2 taxa=$3 dpr=$4 base=$5
  local fontes="$F43_TEMP/editor-fontes"
  local dado="$F43_TEMP/dados/editor-$modo-$perfil-$taxa-$dpr-$base.jsonl"
  [[ ! -f $dado ]] || return 0
  if [[ ! -f $fontes/pronto ]]; then
    mkdir -p "$fontes"
    git archive af9fdeb bancada/editor-fraco/{chromium.sh,executar.sh,medir.mjs,pagina.mjs,prototipos} |
      tar -x -C "$fontes"
    (cd "$fontes" && git apply "$aqui/editor-f42.patch")
    touch "$fontes/pronto"
  fi
  local variante=selecao-original
  [[ $base == 0741412 ]] || variante=selecao-otimizado
  local pasta
  pasta=$(mktemp -d "$F43_TEMP/ensaio.XXXXXX")
  local rc=0
  F42_TEMP="$pasta" F42_BASE="$base" F43_PERFIL="$perfil" F43_DPR="$dpr" F43_TAXA="$taxa" F42_TAXAS="$taxa" \
    F42_GESTOS="${F43_GESTOS_EDITOR:-selecionar}" F42_PARES="${F43_PARES:-5}" \
    "$fontes/bancada/editor-fraco/executar.sh" "$modo" "$dado.parcial" "$variante" || rc=$?
  if [[ $rc -ne 0 && ( $modo != prova || $rc -ne 2 ) ]]; then
    return "$rc"
  fi
  mv "$dado.parcial" "$dado"
}

casos_prova() {
  local cena=$1
  local pista n vistas vista
  local -a cargas casos=()
  if [[ $cena == a8 ]]; then
    cargas=('tudo-caro 1000 toda toda-normal zoom-normal zoom arrasto zoom-arrasto' 'cima4 1000 toda')
  else
    cargas=('cima4 1000 toda zoom arrasto zoom-arrasto' 'apocalipse 200 toda zoom arrasto zoom-arrasto')
  fi
  for carga in "${cargas[@]}"; do
    read -r pista n vistas <<< "$carga"
    for vista in $vistas; do
      casos+=("{\"pista\":\"$pista\",\"n\":$n,\"vista\":\"$vista\"}")
    done
  done
  (IFS=,; printf '[%s]' "${casos[*]}")
}

case "${1:-matriz}" in
  piloto) rodar v27 b 4 1 a8 tudo-caro 1000 toda 0 ;;
  piloto-provas)
    editor prova b 1 1 0741412
    rodar v27 b 1 1 a8 tudo-caro 1000 zoom-arrasto 1 ;;
  matriz)
    for perfil_dpr in ${F43_PERFIS:-a-4-1 a-1-1 b-4-1 a-1-2}; do
      perfil_dpr=${perfil_dpr//-/ }
      read -r perfil taxa dpr <<< "$perfil_dpr"
      for base in v27 opt; do
        rodar "$base" "$perfil" "$taxa" "$dpr" a8 tudo-caro 1000 toda 0
        rodar "$base" "$perfil" "$taxa" "$dpr" f35 cima4 1000 toda 0
      done
      editor fita "$perfil" "$taxa" "$dpr" 0741412
      editor fita "$perfil" "$taxa" "$dpr" 96ccda2
    done ;;
  provas)
    for perfil in ${F43_PERFIS_PROVA:-a b}; do
      for base in v27 opt; do
        for dpr in 1 2; do
          sha=0741412
          [[ $base == v27 ]] || sha=96ccda2
          editor prova "$perfil" 1 "$dpr" "$sha"
          for cena in a8 f35; do
            F40_CASOS_PROVA=$(casos_prova "$cena") rodar "$base" "$perfil" 1 "$dpr" "$cena" conjunto 1000 conjunto 1
          done
        done
      done
    done ;;
  *) exit 2 ;;
esac
