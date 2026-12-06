#!/usr/bin/bash
set -euo pipefail
aqui=$(cd "$(dirname "$0")" && pwd)
pasta=${F66_TEMP:?Informe um diretório temporário preparado}
if [[ ${1:-} == preparar ]]; then
  mkdir -p "$pasta"/{original,restaurada,v27}
  git archive c0dfc97 | tar -x -C "$pasta/original"
  git archive b953bc6 | tar -x -C "$pasta/restaurada"
  git archive 0741412 | tar -x -C "$pasta/v27"
  git archive 96ccda2 bancada/queda bancada/pistas-teste bancada/pistas-estresse/tudo-caro.json | tar -x -C "$pasta"
  cp "$aqui/../desenho-deterministico/quadros.mjs" "$pasta/quadros.mjs"
  patch -s "$pasta/quadros.mjs" "$aqui/fita.patch"
  node "$aqui/../oficial-imagem/plano.mjs" | node -e 'let s=""; process.stdin.on("data",c=>s+=c); process.stdin.on("end",()=>console.log(JSON.stringify(JSON.parse(s).filter(x=>x.caso.includes("/3d/")))))' > "$pasta/plano.json"
  exit
fi
perfil=${1:?Informe surge ou b}
case "$perfil" in surge) cpus=4-11; display=253 ;; b) cpus=20-27; display=251 ;; *) exit 2 ;; esac
fila="$HOME/liderancas/carga.tsv"
chave="gude-f66-$perfil-$$"
(
  flock -x 9
  awk 'NR==1 {exit !($1 <= 60)}' /proc/loadavg || { echo 'Load1 acima de 60' >&2; exit 61; }
  while IFS=$'\t' read -r dono frente data descricao pid resto; do
    if [[ $pid =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then
      printf 'Carga ativa: %s %s PID %s\n' "$dono" "$frente" "$pid" >&2
      exit 62
    fi
  done < "$fila"
  printf 'gude\t%s\t%s\tF66 fita %s\t%s\n' "$chave" "$(date -u -Is)" "$perfil" "$$" >> "$fila"
) 9>"$fila.lock"
limpar() {
  ( flock -x 9; awk -F '\t' -v chave="$chave" '$2 != chave' "$fila" > "$fila.$chave"; mv "$fila.$chave" "$fila" ) 9>"$fila.lock"
}
trap limpar EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
export F34_TEMP="$pasta" TMPDIR="$pasta"
exec_cmd=(taskset -c "$cpus" xvfb-run -a -n "$display" -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$aqui/fita.mjs" "$perfil" "$pasta/plano.json")
"${exec_cmd[@]}"
