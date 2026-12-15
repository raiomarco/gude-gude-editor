set -euo pipefail
t=$1
declare -A rev=([base]=d0b95ec [13]=1fe4434 [14]=c74bdf8 [17]=dba0472 [8]=53dfe01 [9]=75e4975 [11]=1dad782 [22]=b1b9fe0 [4]=7a0641a [23]=e55561d)
for i in base 13 14 17 4 8 9 11 22 23; do
  git rev-parse "${rev[$i]}" >"$t/$i.sha"
  echo "$i $(cat "$t/$i.sha")"
  if [[ $i =~ ^(13|14|17)$ ]]; then git diff --stat d0b95ec "${rev[$i]}"; fi
done
for i in 13 14 17;do
  for j in 13 14 17 4 8 9 11 22 23;do
    [[ $j =~ ^(13|14|17)$ && $j -le $i ]] && continue
    echo "$i + $j"
    git merge-tree --write-tree "${rev[$i]}" "${rev[$j]}"
  done
done
juntar() {
  local a=${rev[$1]} b=${rev[$2]} tree
  tree=$(git merge-tree --write-tree "$a" "$b")
  rev[$3]=$(git commit-tree "$tree" -p "$a" -p "$b" -m 'Combinação temporária de prova')
  echo "$1 + $2 = $3 $tree"
  echo "$tree" > "$t/$3.sha"
}
juntar 13 14 dupla
juntar dupla 17 trio
mkdir -p "$t/trio"
git archive "$(cat "$t/trio.sha")" | tar -xC "$t/trio"
anterior=trio
for i in 4 8 9 11 22 23;do
  echo "trio + $i"
  git merge-tree --write-tree "${rev[trio]}" "${rev[$i]}"
  juntar "$anterior" "$i" "ate-$i"
  anterior="ate-$i"
done
for i in base 13 14; do git merge-tree --write-tree "${rev[$i]}" "${rev[17]}" > "$t/$i.worker"; done
cp "$t/17.sha" "$t/17.worker"
cp "$t/trio.sha" "$t/trio.worker"
