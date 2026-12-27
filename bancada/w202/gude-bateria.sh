#!/usr/bin/env bash
set -u
MOTOR="${1:?uso: gude-bateria.sh <firefox|webkit>}"
DIR="bancada/w202/dados"
mkdir -p "$DIR"
ROD="bash bancada/w202/gude-rodar-docker.sh"

rodar() {
  local saida="$1"; shift
  rm -f "$saida"
  echo ">>> [$MOTOR] $(date +%H:%M:%S) $*"
  $ROD "$@" || echo "!!! [$MOTOR] exit=$? em $saida (continuando)"
}

# 0. Abertura (modulepreload + controle P)
rodar "$DIR/abertura-$MOTOR.jsonl" bancada/w202/gude-abertura.mjs "$DIR/abertura-$MOTOR.jsonl" --motor "$MOTOR"

# 1. Editor
rodar "$DIR/img-editor-fb-$MOTOR.jsonl"   bancada/w202/gude-imagem.mjs editor "$DIR/img-editor-fb-$MOTOR.jsonl"   --motor "$MOTOR" --pista freio-e-barreira --mutante
rodar "$DIR/img-editor-fbq-$MOTOR.jsonl"  bancada/w202/gude-imagem.mjs editor "$DIR/img-editor-fbq-$MOTOR.jsonl"  --motor "$MOTOR" --pista freio-barreira-queda
rodar "$DIR/img-editor-tc-$MOTOR.jsonl"   bancada/w202/gude-imagem.mjs editor "$DIR/img-editor-tc-$MOTOR.jsonl"   --motor "$MOTOR" --pista tudo-caro
rodar "$DIR/img-editor-cima4-$MOTOR.jsonl" bancada/w202/gude-imagem.mjs editor "$DIR/img-editor-cima4-$MOTOR.jsonl" --motor "$MOTOR" --pista cima4

# 2. Testar sem Worker
rodar "$DIR/img-testar-fb-pag-$MOTOR.jsonl"    bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-fb-pag-$MOTOR.jsonl"    --motor "$MOTOR" --pista freio-e-barreira --mutante
rodar "$DIR/img-testar-fbq-pag-$MOTOR.jsonl"   bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-fbq-pag-$MOTOR.jsonl"   --motor "$MOTOR" --pista freio-barreira-queda --queda
rodar "$DIR/img-testar-tc-pag-$MOTOR.jsonl"    bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-tc-pag-$MOTOR.jsonl"    --motor "$MOTOR" --pista tudo-caro --mutante
rodar "$DIR/img-testar-cima4-pag-$MOTOR.jsonl" bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-cima4-pag-$MOTOR.jsonl" --motor "$MOTOR" --pista cima4-corte

# 3. Testar com Worker (?worker=1)
rodar "$DIR/img-testar-fb-wrk-$MOTOR.jsonl"    bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-fb-wrk-$MOTOR.jsonl"    --motor "$MOTOR" --pista freio-e-barreira --worker --mutante
rodar "$DIR/img-testar-fbq-wrk-$MOTOR.jsonl"   bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-fbq-wrk-$MOTOR.jsonl"   --motor "$MOTOR" --pista freio-barreira-queda --worker
rodar "$DIR/img-testar-tc-wrk-$MOTOR.jsonl"    bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-tc-wrk-$MOTOR.jsonl"    --motor "$MOTOR" --pista tudo-caro --worker --mutante
rodar "$DIR/img-testar-cima4-wrk-$MOTOR.jsonl" bancada/w202/gude-imagem.mjs testar "$DIR/img-testar-cima4-wrk-$MOTOR.jsonl" --motor "$MOTOR" --pista cima4-corte --worker

# 4. Queda + grade adiada
rodar "$DIR/queda-fb-$MOTOR.jsonl" bancada/w202/gude-queda-grade.mjs "$DIR/queda-fb-$MOTOR.jsonl" --motor "$MOTOR" --pista freio-barreira-queda
rodar "$DIR/queda-tc-$MOTOR.jsonl" bancada/w202/gude-queda-grade.mjs "$DIR/queda-tc-$MOTOR.jsonl" --motor "$MOTOR" --pista tudo-caro

# 5. Uso (gesto real, página e Worker)
rodar "$DIR/uso-$MOTOR-pag.jsonl" bancada/w202/gude-uso.mjs "$DIR/uso-$MOTOR-pag.jsonl" --motor "$MOTOR" --mutante
rodar "$DIR/uso-$MOTOR-wrk.jsonl" bancada/w202/gude-uso.mjs "$DIR/uso-$MOTOR-wrk.jsonl" --motor "$MOTOR" --worker

# 6. Queda simulada de Worker (abertura e passo 60)
rodar "$DIR/worker-falha-$MOTOR.jsonl" bancada/w202/gude-worker-falha.mjs "$DIR/worker-falha-$MOTOR.jsonl" --motor "$MOTOR"

echo "=== FIM BATERIA $MOTOR ($(date +%H:%M:%S)) ==="
