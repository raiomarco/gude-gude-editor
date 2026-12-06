#!/usr/bin/bash
set -euo pipefail
perfil=${1:?Informe software ou rtx}
etapa=${2:?Informe testar ou editor}
saida=${3:?Informe diretório exclusivo}
raiz=$(git rev-parse --show-toplevel)
aqui="$raiz/bancada/worker-otimizado/pagina-direta"
mkdir -p "$saida"
export F45_TEMP=$(cd "$saida" && pwd)
export F42_TEMP="$F45_TEMP" F50_PAGINA="${F63_PAGINA:?}" F42_BASE=0741412
export F45_SCOPE="gude-f63-pagina-$perfil-$etapa-$$"
export F42_SCOPE="$F45_SCOPE-editor" F55_SEM_SMOKE=1
export F45_CHROMIUM_CPUS=20-27
if [[ $perfil == rtx ]]; then export F45_CHROMIUM_CPUS=4-11; else export F50_SOFTWARE=1; fi
export F34_CPUS="$F45_CHROMIUM_CPUS"
fila="$HOME/liderancas/carga.tsv"
registrar() {
  flock -x 9
  awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg || { echo 'Carga acima de 60' >&2; return 1; }
  if awk -F '\t' '$1 == "gude" { achou=1 } END { exit !achou }' "$fila"; then echo 'GUDE já tem carga ativa' >&2; return 1; fi
  printf 'gude\t%s\t%s\tF63 página %s %s\t%s\n' "$F45_SCOPE" "$(date -Is)" "$perfil" "$etapa" "$$" >> "$fila"
}
limpar() { flock -x 9; awk -F '\t' -v chave="$F45_SCOPE" '$2 != chave' "$fila" > "$fila.$F45_SCOPE"; mv "$fila.$F45_SCOPE" "$fila"; }
registrar 9>"$fila.lock"
trap 'limpar 9>"$fila.lock"' EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
cat > "$F45_TEMP/chromium.sh" <<'EOF'
#!/usr/bin/bash
exec systemd-run --user --scope --quiet --collect --unit="${F45_SCOPE}-${F34_PERFIL}" -p MemoryMax=4G -- taskset -c "$F34_CPUS" env DBUS_SESSION_BUS_ADDRESS="unix:path=$F34_TEMP/sem-barramento" "$F34_BIN" "$@"
EOF
chmod +x "$F45_TEMP/chromium.sh"
export TMPDIR="$F45_TEMP"
cd "$raiz"
if [[ $etapa == testar ]]; then
  id=b; [[ $perfil != rtx ]] || id=a
  taskset -c "$F45_CHROMIUM_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 2 node "$aqui/testar.mjs" "$F63_PAGINA" "$F45_TEMP/testar.jsonl" "$id-1" "$id-2"
elif [[ $etapa == editor ]]; then
  export F42_N=200 F42_GESTOS=peca,zoom,gerar
  for F55_EDITOR_WORKER in 0 1; do
    export F55_EDITOR_WORKER
  for F49_DPR in 1 2; do
    export F49_DPR
    for F49_CUSTO in 2 9; do
      export F49_CUSTO
      if [[ $F49_CUSTO == 2 ]]; then export F42_CASOS=longe,recorte; else export F42_CASOS=longe,choque; fi
      taskset -c "$F45_CHROMIUM_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
        taskset -c 2 node "$aqui/editor.mjs" prova "$F45_TEMP/editor-$F55_EDITOR_WORKER-$F49_DPR-$F49_CUSTO.jsonl" "$F63_PAGINA"
    done
  done
  done
else echo 'Etapa desconhecida' >&2; exit 1; fi
