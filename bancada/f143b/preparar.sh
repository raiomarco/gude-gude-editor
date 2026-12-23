#!/bin/bash
# preparar.sh: monta /tmp/gude-f143b a partir do clone (rodar da raiz da worktree de aud/f143b, com `git fetch origin` feito). Não roda prova.
set -euo pipefail
T=${T:-/tmp/gude-f143b}; AQUI=$(cd "$(dirname "$0")" && pwd)
cd "$(git -C "$AQUI" rev-parse --show-toplevel)"   # (git archive só leva a pasta atual)
[ ! -e "$T" ] || { echo "$T já existe: apague antes"; exit 1; }
mkdir -p "$T"/{ref,casos,saida,saida-c,dados}
git archive origin/bancada-2.97 | tar x -C "$T/ref"
(cd "$T/ref" && patch -s --batch -p1 < "$AQUI/bancada-2.97.patch")
# V = v2.97, P = pr/grade-adiada, C = F143, E = só a folga, D = folga + confirmação
for v in V:d0b95eca P:48c5c539 C:3d067854 E:7f104c5c D:8cb63297; do mkdir "$T/${v%%:*}"; git archive "${v#*:}" | tar x -C "$T/${v%%:*}"; done
cp "$AQUI"/*.mjs "$AQUI"/*.sh "$AQUI/pistas.txt" "$T/"
node "$AQUI/montar.mjs" "$T" "$AQUI/modo/fisica.js"
echo "pronto em $T: $(wc -l < "$T/casos.txt") casos, $(wc -w < "$T/pistas.txt") pistas"
