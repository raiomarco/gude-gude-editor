#!/usr/bin/bash
set -euo pipefail
perfil=${1:?perfil}
saida=${2:?diretório}
raiz=$(git rev-parse --show-toplevel)
mkdir -p "$saida"
export F42_TEMP=$(cd "$saida" && pwd) TMPDIR="$saida"
export F42_SCOPE="gude-f60-app-$perfil-$$" F42_N=200 F42_BASE=0741412 F55_PERFIL="$perfil"
if [[ $perfil == rtx ]]; then export F55_CPUS=4-11; else export F55_CPUS=20-27; fi
fila="$HOME/liderancas/carga.tsv"
registrar() {
 flock -x 9
 awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg || return 1
 if awk -F '\t' '$1 == "gude" { achou=1 } END { exit !achou }' "$fila"; then echo 'GUDE já tem carga ativa' >&2; return 1; fi
 printf 'gude\t%s\t%s\tF60 app %s\t%s\n' "$F42_SCOPE" "$(date -Is)" "$perfil" "$$" >> "$fila"
}
limpar() { flock -x 9; awk -F '\t' -v chave="$F42_SCOPE" '$2 != chave' "$fila" > "$fila.$F42_SCOPE"; mv "$fila.$F42_SCOPE" "$fila"; }
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
cd "$raiz"
for F60_WORKER in 0 1; do
 export F60_WORKER
 for F49_DPR in 1 2; do
  export F49_DPR
  for F49_CUSTO in 2 9; do
   export F49_CUSTO
   if [[ $F60_WORKER == 0 ]]; then
    export F42_GESTOS=peca
    if [[ $F49_CUSTO == 2 ]]; then export F42_CASOS=longe,mista,recorte,choque,campo,largura,encontro; else export F42_CASOS=longe,mista,choque,encontro; fi
   else
    export F42_GESTOS=peca,zoom F42_CASOS=longe,recorte
   fi
   taskset -c "$F55_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node bancada/editor-otimizado/app/medir.mjs prova "$F42_TEMP/app-$F60_WORKER-$F49_DPR-$F49_CUSTO.jsonl" 0741412 6e8594b
   if [[ $F60_WORKER == 0 ]]; then
    export F42_GESTOS=camera,zoom,selecionar,gerar,colar,desfazer F42_CASOS=longe,mista
    taskset -c "$F55_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node bancada/editor-otimizado/app/medir.mjs prova "$F42_TEMP/gestos-$F49_DPR-$F49_CUSTO.jsonl" 0741412 6e8594b
   fi
  done
 done
done
