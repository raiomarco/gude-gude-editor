#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
git show 921b6424:bancada/f117b/adaptar.py > "$t/adaptar.py"
git show 921b6424:bancada/f117b/preparar.sh | sed '/^base=/,/^\[\[/d; /^echo "\$cand"/,/^git merge-tree/d; s/gude-f117b/gude-f120/' > "$t/montar.sh"
bash "$t/montar.sh" "$t" "$a"
sed -i 's/8-15/16-23/g;s/taskset -c 15/taskset -c 23/g' "$t/visual/r/perfil.sh"
python3 -I "$t/adaptar.py" "$t"
python3 -I "$a/../f119/adaptar.py" "$t" "$a/../f119"
