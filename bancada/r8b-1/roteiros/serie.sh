set -euo pipefail
t=$1
cd "$t"
if [[ ! -e e/transporte.jsonl || $(wc -l <e/transporte.jsonl) != 6 ]]; then node r/transporte.mjs "$t" > e/transporte.jsonl; fi
rodar() {
  local nome=$1 rc=0
  shift
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
  echo "$(date -Is) $nome"
  if [[ "$nome" != ganho-* && -s "e/$nome.jsonl" ]]; then
    cp "e/$nome.jsonl" "$t/$nome.anterior"
    export R8_RETOMAR="$t/$nome.anterior"
  else
    unset R8_RETOMAR
  fi
  bash r/perfil.sh "$t" "$@" >> "e/$nome.jsonl" 2>> "$nome.err" || rc=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" >> e/etapas.tsv
  if (( rc )); then tail -c1800 "$nome.err"; return "$rc"; fi
}
ganho() {
  printf "%s\t%s\n" "$(date -Is)" "$(cut -d" " -f1 /proc/loadavg)" >> e/carga.tsv
  for p in rtx software; do
    if [[ -f e/ganho-$p.jsonl ]] && [[ $(grep -c '"valida":true' e/ganho-$p.jsonl) == 111 ]]; then continue; fi
    if awk '{exit ($1>=10)}' /proc/loadavg; then rodar ganho-$p ganho "$p" 1 2 0; fi
  done
}
for dpr in 1 2; do
  for perfil in rtx software; do
    for custo in 2 9; do
      for worker in 0 1; do
        for grupo in r5 cortes; do
          nome=$grupo-$perfil-$dpr-$custo-w$worker
          if [[ -f e/etapas.tsv ]] && grep -q $'\t'"$nome"$'\t0$' e/etapas.tsv; then continue; fi
          ganho
          rodar "$nome" "$grupo" "$perfil" "$dpr" "$custo" "$worker"
        done
      done
    done
  done
done
ganho
