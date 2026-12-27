#!/usr/bin/env bash
set -euo pipefail

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
DADOS="$REPO/bancada/x204/dados"
mkdir -p "$DADOS"

INTEGRACAO="70f84389d8508cc4ca39d7103f6864f7bf145e52"
PR_CHECKPOINT="d3aa3dfe60200629ddda97fa826b5dead70a26d8"
PR_LIMITE="5760c51859cbb76acef86fb9716982b37c2585e0"

WT="/tmp/gude-x204-juncao-$$"
CTRL="/tmp/gude-x204-juncao-ctrl-$$"

limpar() {
  git -C "$REPO" worktree remove --force "$WT" >/dev/null 2>&1 || rm -rf "$WT"
  rm -rf "$CTRL"
}
trap limpar EXIT

LOAD1="$(awk '{print $1}' /proc/loadavg)"
if awk "BEGIN{exit !($LOAD1 > 60)}"; then
  echo "load1=$LOAD1 acima de 60; abortando" >&2
  exit 1
fi

MERGE_LOG="$DADOS/juncao-merge.txt"
{
  echo "data_brt=$(TZ=America/Maceio date -Iseconds)"
  echo "load1=$LOAD1"
  echo "base_integracao=$INTEGRACAO"
  echo "pr_checkpoint_onda=$PR_CHECKPOINT"
  echo "pr_limite_par=$PR_LIMITE"
} > "$MERGE_LOG"

git -C "$REPO" worktree add --detach "$WT" "$INTEGRACAO" >> "$MERGE_LOG" 2>&1

echo "--- merge pr/checkpoint-onda ($PR_CHECKPOINT) ---" >> "$MERGE_LOG"
if ! git -C "$WT" merge --no-edit "$PR_CHECKPOINT" >> "$MERGE_LOG" 2>&1; then
  echo "CONFLITO ao mesclar pr/checkpoint-onda" | tee -a "$MERGE_LOG"
  git -C "$WT" status -s | tee -a "$MERGE_LOG"
  exit 3
fi

echo "--- merge pr/limite-par ($PR_LIMITE) ---" >> "$MERGE_LOG"
if ! git -C "$WT" merge --no-edit "$PR_LIMITE" >> "$MERGE_LOG" 2>&1; then
  echo "CONFLITO ao mesclar pr/limite-par" | tee -a "$MERGE_LOG"
  git -C "$WT" status -s | tee -a "$MERGE_LOG"
  exit 4
fi

JUNCAO_HEAD="$(git -C "$WT" rev-parse HEAD)"
JUNCAO_TREE="$(git -C "$WT" rev-parse HEAD^{tree})"
{
  echo "juncao_head=$JUNCAO_HEAD"
  echo "juncao_tree=$JUNCAO_TREE"
  echo "--- diff stat contra integracao 24 PRs ---"
  git -C "$WT" diff --stat "$INTEGRACAO..HEAD"
} >> "$MERGE_LOG"

cat "$MERGE_LOG"

REF_LOG="$DADOS/juncao-64.txt"
: > "$REF_LOG"

rodar_ref() {
  local alvo="$1"
  local ref="$2"
  local saida="$3"
  systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
    node "$REPO/bancada/conferir.mjs" comparar "$alvo" "$ref" > "$saida" 2>&1
}

TMP_OUT="/tmp/gude-x204-refout-$$"
mkdir -p "$TMP_OUT"
trap 'rm -rf "$TMP_OUT"; limpar' EXIT

REFS=( "$REPO"/bancada/referencia-4c7ba5b*.json )
PIDS=()
IDX=0
FALHOU=0

for ref in "${REFS[@]}"; do
  base_nome="$(basename "$ref")"
  out="$TMP_OUT/$base_nome.out"
  rodar_ref "$WT" "$ref" "$out" &
  PIDS+=("$!:$base_nome:$out")
  IDX=$((IDX + 1))
  if (( ${#PIDS[@]} >= 4 )); then
    for item in "${PIDS[@]}"; do
      pid="${item%%:*}"; rest="${item#*:}"; nome="${rest%%:*}"; arq="${rest#*:}"
      if ! wait "$pid"; then FALHOU=1; fi
      echo "=== $nome ===" >> "$REF_LOG"
      cat "$arq" >> "$REF_LOG"
    done
    PIDS=()
  fi
done
for item in "${PIDS[@]}"; do
  pid="${item%%:*}"; rest="${item#*:}"; nome="${rest%%:*}"; arq="${rest#*:}"
  if ! wait "$pid"; then FALHOU=1; fi
  echo "=== $nome ===" >> "$REF_LOG"
  cat "$arq" >> "$REF_LOG"
done

IGUAIS="$(grep -c '^IGUAL' "$REF_LOG" || true)"
DIFS="$(grep -c '^DIFERENTE' "$REF_LOG" || true)"
echo "RESUMO_64: iguais=$IGUAIS diferentes=$DIFS falhou=$FALHOU" | tee -a "$REF_LOG"
if [[ "$FALHOU" != "0" || "$IGUAIS" != "64" || "$DIFS" != "0" ]]; then
  echo "ERRO nas 64 referências!" >&2
  exit 1
fi

# Controle plantado na junção (erro em lugaresNoCheckpoint de fisica.js -> tem de ser acusado)
cp -a "$WT" "$CTRL"
node -e '
const fs = require("fs");
const p = process.argv[1];
let s = fs.readFileSync(p, "utf8");
const de = "lado = Math.ceil(RAIO * 2.2)";
const para = "lado = Math.ceil(RAIO * 0.5)";
if (!s.includes(de)) throw new Error("âncora ausente no controle da junção");
fs.writeFileSync(p, s.replace(de, para));
' "$CTRL/fisica.js"

CTRL_LOG="$DADOS/juncao-controle.txt"
{
  echo "controle=lugaresNoCheckpoint_lado_0.5"
  echo "referencia=referencia-4c7ba5b-v300.json"
} > "$CTRL_LOG"

set +e
rodar_ref "$CTRL" "$REPO/bancada/referencia-4c7ba5b-v300.json" "$TMP_OUT/ctrl.out"
CTRL_RC=$?
set -e
cat "$TMP_OUT/ctrl.out" >> "$CTRL_LOG"
echo "controle_rc=$CTRL_RC" >> "$CTRL_LOG"
if [[ "$CTRL_RC" -eq 0 ]]; then
  echo "DEFEITO DA PROVA: controle plantado na junção NÃO foi acusado!" | tee -a "$CTRL_LOG"
  exit 5
fi
echo "CONTROLE_ACUSADO_OK (rc=$CTRL_RC)" | tee -a "$CTRL_LOG"
