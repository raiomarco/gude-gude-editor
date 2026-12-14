#!/usr/bin/bash
set -euo pipefail
t=$1
for perfil in a b; do
 for w in 0 1; do
  for custo in 2 9; do
    export F109=$(cat "$t/w$w.json")
    export F98C_REPETIR=f73-$perfil-w$w-$custo-d12
    arquivo=dados/$F98C_REPETIR.jsonl.gz
    [[ -f $arquivo ]] || continue
    n=$(gzip -dc "$arquivo" | jq -sc '[.[]|select(.tipo=="tomada" and (.variantes|length)>0)|.caso]|unique|length')
    if (( ! n )); then continue; fi
    for tempo in 0 1; do
      out=extras-$F98C_REPETIR-$tempo
      [[ ! -f dados/$out.jsonl.gz ]] || continue
      unset F98C_TEMPO
      if ((tempo)); then export F98C_TEMPO=1; fi
      echo "$(date -Is) $out $n casos"
      export F109_RETOMAR="$t/$out.jsonl"
      until awk '{exit $1>60}' /proc/loadavg; do sleep 10; done
      bash "$t/prova/navegador.sh" "$t/prova" f73 "$perfil" "$w" "$custo" 1,2 >> "$F109_RETOMAR" 2>> "$t/$out.err"
      test "$(grep -c '"tipo":"base-extra"' "$F109_RETOMAR")" -eq "$((300*n))"
      gzip -1c "$F109_RETOMAR" > "dados/$out.jsonl.gz"
    done
  done
 done
done
