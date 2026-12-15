set -euo pipefail
t=$1
cd "$t/aud"
d="$t/e/a27"
mkdir -p "$d"
git rev-parse 1dad782 > "$t/11b.sha"
git merge-tree --write-tree 1dad782 b1b9fe0 > "$t/11b22.sha"
for id in 11b 11b22;do
  mkdir -p "$t/$id"
  git archive "$(cat "$t/$id.sha")"|tar xf - -C "$t/$id"
  node "$t/r/montagem.mjs" "$t" "$id" > "$d/montagem-$id.jsonl"
done
node "$t/r/vertice.mjs" "$t" > "$d/vertice.jsonl"
# Só o editor. A pista mista de 500 peças excede o limite público de código.
export ALVOS='11b 11b22'
for p in rtx software;do
  for custo in 2 9;do
    for n in 200 500;do
      nome=$p-$custo-$n
      if [[ -e "$d/etapas.tsv" ]] && grep -q "$nome$" "$d/etapas.tsv";then continue;fi
      while ! awk '{exit ($1>60)}' /proc/loadavg;do sleep 15;done
      filtro='^editor/'
      if [[ $n == 500 ]]; then filtro='^editor/(peca|camera|zoom|selecionar)/';fi
      echo "$(date -Is) $nome"
      export R8_PECAS="$n"
      bash "$t/r/perfil.sh" "$t" r5 "$p" 1 "$custo" 0 "$filtro" > "$d/$nome.jsonl"
      printf '%s\t%s\n' "$(date -Is)" "$nome" >> "$d/etapas.tsv"
    done
  done
done
python3 -I "$t/r/conferir-a27.py" "$d" > "$d/resumo.tsv"
