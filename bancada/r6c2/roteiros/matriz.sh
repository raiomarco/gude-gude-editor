#!/usr/bin/bash
set -euo pipefail
t=$1
shift
conjunto=$(realpath bancada/r6c2/evidencias/ladrilhos/conjunto-base.json)
mkdir -p "$t/dados/matriz"
falhou=0

rodar() {
  local nome=$1
  shift
  local saida="$t/dados/matriz/$nome.jsonl"
  local log="$t/dados/matriz/$nome.err"
  if [[ -f $log ]] && rg -q 'Finished with result: success' "$log"; then
    printf '%s %s já concluída\n' "$(date -Is)" "$nome"
    return
  fi
  printf '%s %s\n' "$(date -Is)" "$nome"
  cat /proc/loadavg
  if systemd-run --user --unit="gude-r6c2-matriz-$nome" --collect --working-directory="$PWD" \
      --setenv=R6C2_CONJUNTO="$conjunto" --setenv=R6C2_MATRIZ_COMPLETA=1 \
      --setenv=R6C_CONCORRENCIA_F73=2 --wait --pipe \
      bash "$t/carga.sh" "matriz-$nome" "$@" > "$saida" 2> "$log"; then
    printf '%s OK\n' "$nome"
  else
    falhou=1
    printf '%s falhou\n' "$nome" >&2
    tail -15 "$log" >&2
  fi
}

navegador() {
  local nome=$1
  shift
  rodar "$nome" bash "$t/navegador.sh" "$t" "$@"
}

for etapa in "$@"; do
  case $etapa in
    fisica)
      rodar fisica python3 "$t/fisica-paralela.py" "$t"
      rodar recuo-worker node "$t/recuo-worker.mjs"
      continue
      ;;
    recomecar)
      rodar recomecar bash "$t/recomecar.sh" "$t"
      continue
      ;;
  esac
  for perfil in a b; do
    case $etapa in
      checkpoints|tempo-checkpoints|tempo-abertura|tempo-arrasto)
        navegador "$etapa-$perfil" "$etapa" "$perfil" 1
        continue
        ;;
    esac
    for worker in 0 1; do
      case $etapa in
        fps|arrasto)
          navegador "$etapa-$perfil-w$worker" "$etapa" "$perfil" "$worker"
          continue
          ;;
      esac
      for custo in 2 9; do
        case $etapa in
          r5)
            for dpr in 1 2; do
              navegador "$etapa-$perfil-w$worker-$custo-dpr$dpr" "$etapa" "$perfil" "$worker" "$custo" "$dpr"
            done
            ;;
          f73|cortes)
            navegador "$etapa-$perfil-w$worker-$custo" "$etapa" "$perfil" "$worker" "$custo"
            ;;
          *) exit 64 ;;
        esac
      done
    done
  done
done
exit "$falhou"
