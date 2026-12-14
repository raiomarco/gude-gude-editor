set -eu
t=$1
cd "$t/aud"
for n in base 8 9 7 89 897; do
  sha=$(git -C "$t/$n" rev-parse HEAD)
  echo "$n $sha $(git rev-parse "$sha^{tree}")"
  git diff --stat d4de034 "$sha"
  git diff --check d4de034 "$sha"
  git merge-tree --write-tree "$sha" 97eb88f
done
for par in base:8 base:9 base:7 8:9 8:7 9:7 89:7; do
  a=$(git -C "$t/${par%:*}" rev-parse HEAD)
  b=$(git -C "$t/${par#*:}" rev-parse HEAD)
  echo "$par"
  git merge-tree --write-tree "$a" "$b"
done
