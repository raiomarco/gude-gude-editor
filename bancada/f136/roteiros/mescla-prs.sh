#!/usr/bin/bash
set -euo pipefail

alvo="${1:-v297/ima-grade}"
prs=(
  codificar
  grade-fina
  preparar-pista
  montagem-editor
  desenho-cache
  reuso-editor
  worker-testar
  lados-faixas
  batalha-vetor
  canhao-indice
  grade-laco
  setas-caixa
  cores-canhao
  passo-js
  gosma
)

wt="${2:-/tmp/gude-f136-merge-prs}"
limpar() {
  git worktree remove --force "$wt" >/dev/null 2>&1 || true
}
trap limpar EXIT

git worktree add --detach "$wt" "$alvo" >/dev/null 2>&1

# 1) Um a um com cada origin/pr/*
for p in "${prs[@]}"; do
  git -C "$wt" checkout --detach "$alvo" >/dev/null 2>&1
  git -C "$wt" merge --no-commit --no-ff "origin/pr/$p" >/dev/null 2>&1
  for js in "$wt"/*.js; do
    [[ "$(basename "$js")" == rapier* ]] && continue
    node --check "$js"
  done
  arqs=$(git -C "$wt" diff --cached --name-only | tr '\n' ',' | sed 's/,$//')
  git -C "$wt" merge --abort >/dev/null 2>&1 || git -C "$wt" reset --hard "$alvo" >/dev/null 2>&1
  printf '{"modo":"individual","pr":"origin/pr/%s","ok":true,"arquivos":"%s"}\n' "$p" "$arqs"
done

# 2) Mescla cumulativa de TODOS os 15 origin/pr/* + v297/ima-grade
git -C "$wt" checkout --detach "$alvo" >/dev/null 2>&1
for p in "${prs[@]}"; do
  git -C "$wt" merge --no-edit "origin/pr/$p" >/dev/null 2>&1
done
for js in "$wt"/*.js; do
  [[ "$(basename "$js")" == rapier* ]] && continue
  node --check "$js"
done
sha_todos=$(git -C "$wt" rev-parse --short HEAD)
printf '{"modo":"todos-15","total":%d,"ok":true,"tree":"%s"}\n' "${#prs[@]}" "$sha_todos"
