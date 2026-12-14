set -euo pipefail
t=$1
cd "$t"
shift
python3 -I r/verificar.py "$t/e" --parcial > "$t/parcial.json"
jq -e "(.fisica|length)==5" "$t/parcial.json"
bash r/negativo.sh "$t"
if [[ ! -s e/mundos.jsonl ]] || [[ $(wc -l <e/mundos.jsonl) != 30 ]]; then node --no-warnings r/mundos.mjs "$t" "$t/ref/bancada" >e/mundos.jsonl; fi
rodar() {
  local nome=$1 rc=0
  shift
  while ! awk '{exit ($1<=60?0:1)}' /proc/loadavg; do sleep 15; done
  echo "$(date -Is) $nome"
  bash r/perfil.sh "$t" "$@" >> "e/$nome.jsonl" 2>> "$nome.err" || rc=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" >> e/etapas.tsv
  if (( rc )); then tail -c1500 "$nome.err"; return "$rc"; fi
}
ganho() {
  for p in rtx software; do
    if [[ -f e/ganho-$p.jsonl ]] && [[ $(grep -c '"valida":true' e/ganho-$p.jsonl) = 51 ]]; then continue; fi
    if awk '{exit ($1<10?0:1)}' /proc/loadavg; then rodar ganho-$p ganho "$p" 1 2 0; fi
  done
}
for perfil in rtx software; do
  for dpr in 1 2; do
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
until [[ $(grep -h '"valida":true' e/ganho-*.jsonl|wc -l) = 102 ]]; do ganho; sleep 15; done
bash r/resumo.sh "$t"
