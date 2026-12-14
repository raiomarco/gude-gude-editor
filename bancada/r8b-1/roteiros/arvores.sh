set -euo pipefail
t=$1
declare -A rev=([base]=d0b95ec [8]=53dfe01 [9]=383917c [11]=a4b4233 [22]=b1b9fe0 [4]=c84cb44 [23]=e55561d)
for i in base 8 9 11 22 4 23; do
  git rev-parse "${rev[$i]}" >"$t/$i.sha"
  if [[ $i =~ ^(8|9|11|22)$ ]]; then git diff --stat d0b95ec "${rev[$i]}"; fi
  for j in 8 9 11 22 4 23; do
    [[ $i == base || $i == 4 || $i == 23 ]] && [[ $j == 4 || $j == 23 ]] && continue
    [[ $i == $j || ($i != base && $i -gt $j && $j != 4) || $i == 4 || $i == 23 ]] && continue
    echo "$i + $j"
    git merge-tree --write-tree "${rev[$i]}" "${rev[$j]}"
  done
done
for par in '89 8 9' '1122 11 22' 'todos 89 1122'; do
  set -- $par
  tree=$(git merge-tree --write-tree "${rev[$2]}" "${rev[$3]}")
  rev[$1]=$(git commit-tree "$tree" -p "${rev[$2]}" -p "${rev[$3]}" -m 'Combinação temporária de prova')
  echo "$tree" > "$t/$1.sha"
  echo "$1 $tree"
  mkdir "$t/$1"
  git archive "$tree" | tar -xC "$t/$1"
  for j in 4 23; do echo "$1 + $j"; git merge-tree --write-tree "${rev[$1]}" "${rev[$j]}"; done
done
