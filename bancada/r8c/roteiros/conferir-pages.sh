set -euo pipefail
t=$1
cd "$t/aud"
out="$t/prova-pages"
mkdir -p "$out/site/gude-gude-editor"
p="$out/site/gude-gude-editor"
git archive d5ab8728 | tar xf - -C "$p"
for lado in original otimizado; do
  ref=d0b95ec
  if [[ $lado = otimizado ]]; then ref=cea94e1; fi
  dest=$out/$lado
  mkdir -p "$dest"
  git archive "$ref" | tar xf - -C "$dest"
  (cd "$dest" && git apply "$p/bancada/gancho-$lado-v2.97.diff")
  diff -qr "$dest" "$p/$lado"
  echo "$lado $(git rev-parse "$ref") + gancho confirmado"
  (cd "$p/$lado" && find . -type f -print0 | sort -z | xargs -0 sha256sum)
done
