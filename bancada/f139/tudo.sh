#!/bin/bash
set -eu

raiz=$(git rev-parse --show-toplevel)
cd "$raiz"
f=bancada/f139
out="${F139_OUT:-$f/resultados}"
mkdir -p "$out"

cand="${CANDIDATA:-57109e54}"
base_ref="${BASE_REF:-d0b95eca}"
shards="${F139_POS_SHARDS:-4}"

arquivo_carga="${CARGA_TSV:-$HOME/liderancas/carga.tsv}"
id_carga="gude-f139b-tudo-$$"
desc_carga="F139b bateria completa ($cand): posicoes, fisica 57/57, 22 corridas, imagem DPR 1/2 sw/rtx worker"

base_dir="/tmp/gude-f139b-tudo-base-$$"
impl_dir="/tmp/gude-f139b-tudo-impl-$$"

registrar_carga() {
  local acao=$1
  mkdir -p "$(dirname "$arquivo_carga")"
  touch "$arquivo_carga"
  flock -x "$arquivo_carga.lock" flock -x "$arquivo_carga" python3 -I - "$arquivo_carga" "$id_carga" "$desc_carga" "$acao" "$$" <<'PY'
import sys, datetime
_, arquivo, ident, desc, acao, pid = sys.argv
with open(arquivo, "r+", encoding="utf-8") as f:
    f.seek(0)
    linhas = [l for l in f if not l.startswith("gude\t" + ident + "\t")]
    if acao == "inicio":
        iso = datetime.datetime.now().astimezone().isoformat()
        linhas.append("\t".join(["gude", ident, iso, desc, pid]) + "\n")
    f.seek(0)
    f.writelines(linhas)
    f.truncate()
PY
}

limpar() {
  git worktree remove --force "$base_dir" >/dev/null 2>&1 || true
  git worktree remove --force "$impl_dir" >/dev/null 2>&1 || true
  registrar_carga fim || true
}
trap limpar EXIT

esperar_carga() {
  if [ -e /proc/loadavg ]; then
    while awk '$1>60{exit 0} {exit 1}' /proc/loadavg; do sleep 15; done
  fi
}

agora_brt() {
  TZ=America/Maceio date "+%Y-%m-%dT%H:%M:%S%z"
}

registrar_carga inicio
git worktree add --detach "$base_dir" "$base_ref" >/dev/null
git worktree add --detach "$impl_dir" "$cand" >/dev/null

rodar_etapa() {
  local nome=$1
  shift
  case " ${F139_ETAPAS:-$nome} " in *" $nome "*) ;; *) return 0 ;; esac
  esperar_carga
  echo "=== INICIO $nome $(agora_brt) load1=$(cut -d' ' -f1 /proc/loadavg 2>/dev/null || echo -) ==="
  set +e
  "$@"
  local rc=$?
  set -e
  echo "$rc" > "$out/${nome}.rc"
  echo "=== FIM $nome rc=$rc $(agora_brt) load1=$(cut -d' ' -f1 /proc/loadavg 2>/dev/null || echo -) ==="
  return 0
}

rodar_mescla() {
  nice -n 10 bash "$f/mescla.sh" "$cand" > "$out/mescla.txt" 2>&1
}

rodar_posicoes() {
  : > "$out/posicoes.log"
  local pids=() logs=() rc=0
  for ((s=0; s<shards; s++)); do
    local log_s="$out/posicoes-s${s}.jsonl"
    logs+=("$log_s")
    F139_SHARD="${s}/${shards}" F139_POS_LOG="$log_s" \
      nice -n 10 node "$f/posicoes.mjs" "$base_dir" "$impl_dir" >> "$out/posicoes.log" 2>&1 &
    pids+=($!)
  done
  for pid in "${pids[@]}"; do
    if ! wait "$pid"; then
      rc=1
    fi
  done
  if [ "$rc" -eq 0 ]; then
    nice -n 10 node "$f/posicoes.mjs" --resumir "${logs[@]}" > "$out/posicoes.txt" 2>> "$out/posicoes.log" || rc=$?
  fi
  return "$rc"
}

rodar_fisica() {
  nice -n 10 bash "$f/fisica.sh" "$impl_dir" > "$out/fisica.txt" 2>&1
}

rodar_corrida() {
  nice -n 10 node "$f/corrida-checkpoint.mjs" "$base_dir" "$impl_dir" > "$out/corrida-checkpoint.tsv" 2>&1
}

xvfb() {
  if command -v xvfb-run >/dev/null 2>&1 && [ "${F139_HEADLESS:-0}" != "1" ]; then
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' "$@"
  else
    "$@"
  fi
}

rodar_img_sw() {
  : > "$out/imagem-software.jsonl"
  xvfb nice -n 10 node "$f/navegador.mjs" imagem "$out/imagem-software.jsonl" software "$cand" "$base_ref" > "$out/imagem-software.log" 2>&1
}

rodar_img_rtx() {
  : > "$out/imagem-rtx.jsonl"
  # Outra carga na mesma placa pode mudar o raster (F130): espera a vez.
  while systemctl --user list-units --no-legend 'gude-f131b-*.service' 2>/dev/null | grep -q .; do sleep 20; done
  xvfb nice -n 10 node "$f/navegador.mjs" imagem "$out/imagem-rtx.jsonl" rtx "$cand" "$base_ref" > "$out/imagem-rtx.log" 2>&1
}

rodar_resumo_img() {
  nice -n 10 node "$f/resumo.mjs" imagem "$out/imagem-software.jsonl" "$out/imagem-rtx.jsonl" > "$out/resumo-imagem.tsv" 2>&1
  # Resumo de arquivo vazio nao vale como prova: 48 cenarios, 10 tomadas cada.
  grep -q "cenarios=48.*tomadas=480" "$out/resumo-imagem.tsv"
}

rodar_etapa mescla rodar_mescla
rodar_etapa posicoes rodar_posicoes
rodar_etapa fisica rodar_fisica
rodar_etapa corrida-checkpoint rodar_corrida
rodar_etapa imagem-software rodar_img_sw
rodar_etapa imagem-rtx rodar_img_rtx
rodar_etapa resumo-imagem rodar_resumo_img

{
  echo "fim=$(agora_brt)"
  echo "load1=$(cut -d' ' -f1 /proc/loadavg 2>/dev/null || echo -)"
  echo "cand=$(git rev-parse "$cand")"
  for etapa in mescla posicoes fisica corrida-checkpoint imagem-software imagem-rtx resumo-imagem; do
    echo "${etapa}=$(cat "$out/${etapa}.rc" 2>/dev/null || echo missing)"
  done
} > "$out/FIM"
cat "$out/FIM"
