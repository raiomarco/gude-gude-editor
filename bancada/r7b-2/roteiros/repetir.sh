#!/bin/bash
# Iniciar em uma unidade systemd do usuário, com CPU 4 disponível.
set -euo pipefail
r=$(realpath "$(dirname "$0")")
cd "$r/../../.."
t=${1:?diretório temporário absoluto e vazio}
e="$t/saida"
[[ "$t" = /* && -d "$t" && -z "$(ls -A "$t")" ]]
awk '$1>60{exit 1}' /proc/loadavg
arquivo=$HOME/liderancas/carga.tsv
id=gude-r7b2-repetir-$$
limpar() {
  (flock -x 9; sed -i "/^gude\t$id\t/d" "$arquivo") 9>"$arquivo.lock"
}
trap limpar EXIT
(flock -x 9; printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "GUDE v2.96 Node CPU 4,6" "$$" >> "$arquivo") 9>"$arquivo.lock"
bash "$r/preparar.sh" "$t"
bash "$r/conferir.sh" "$t" "$e"
bash "$r/verificar.sh" "$e"
while ! awk '$1<10{ok=1} END{exit !ok}' /proc/loadavg; do sleep 5; done
taskset -c 4 node "$r/medir.mjs" "$t" > "$e/tempos.jsonl" 2> "$t/descartes.jsonl"
node "$r/resumir.mjs" "$e/tempos.jsonl" > "$e/medianas.jsonl"
