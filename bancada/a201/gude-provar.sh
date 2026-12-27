#!/usr/bin/env bash
set -eu
for lado in "$@"; do
  node bancada/v300/provar-fisica.mjs .gude-a201/pura ".gude-a201/$lado" --controles > "bancada/a201/dados/$lado.txt"
  tail -1 "bancada/a201/dados/$lado.txt"
done
