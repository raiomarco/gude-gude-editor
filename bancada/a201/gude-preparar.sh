#!/usr/bin/env bash
set -eu
for par in antiga:d0b95eca pura:4c7ba5b6 junta:70f84389 "$@"; do
  pasta=.gude-a201/${par%:*}
  mkdir -p "$pasta"
  git archive "${par#*:}" | tar -x -C "$pasta"
done
