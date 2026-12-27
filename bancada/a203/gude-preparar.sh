#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .gude-a203/{pura,antiga,checkpoint,limite,prova} bancada/a203/dados
for par in pura:4c7ba5b6 antiga:d0b95eca checkpoint:97b60b99 limite:3f847b97; do
  git archive "${par#*:}" | tar -x -C ".gude-a203/${par%:*}"
done
git archive e992805e bancada | tar -x -C .gude-a203/prova
git show 2a7bd623:bancada/v300/provar-fisica.mjs > .gude-a203/prova/bancada/v300/provar-fisica.mjs
