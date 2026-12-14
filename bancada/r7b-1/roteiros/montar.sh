#!/usr/bin/bash
set -euo pipefail
t=$1
git worktree add --detach "$t/aud" HEAD
git worktree add --detach "$t/ref" 992da96
for item in base:d4de034 8:54fe1ca 9:4071e32 7:5cd6889 89:54fe1ca; do
  git worktree add --detach "$t/${item%:*}" "${item#*:}"
done
git -C "$t/89" merge --no-edit 4071e32
git worktree add --detach "$t/897" "$(git -C "$t/89" rev-parse HEAD)"
git -C "$t/897" merge --no-edit 5cd6889
ln -s aud/bancada/r7b-1/roteiros "$t/r"
mkdir "$t/e"
ln -s r "$t/roteiros"
ln -s bancada295/bancada/rodada-v2.9 "$t/r5"
ln -s f85/prova/f81/3d "$t/f"
bash "$t/r/mesclas.sh" "$t" > "$t/e/mesclas.txt"
bash "$t/r/preparar.sh" "$t"
python3 -I "$t/r/ajustar.py" "$t"
