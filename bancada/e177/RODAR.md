# E177 — Como rodar (Node e Chrome)

## 1. Reproduzir as provas em Node (PowerShell 7, sem navegador)

A pasta de trabalho `$T` fica fora do repositório (ex.: `$env:TEMP\e177-provas`). O executor (`rodar.mjs`) roda em prioridade `BelowNormal`, com teto de **4 processos** simultâneos, grava um arquivo próprio por processo e para automaticamente antes das 05h40 (janela de silêncio do arc).

```powershell
$T = "$env:TEMP\e177-provas"
New-Item -ItemType Directory -Force "$T\scripts","$T\saida" | Out-Null
Copy-Item bancada\e177\* "$T\scripts\" -Exclude chrome,dados,README.md,RODAR.md

# Extrai as árvores das 4 revisões + bancada-2.97
foreach ($par in @(@("V","d0b95eca"), @("B","1ef7ecd0"), @("E1","315cd7ec"), @("M","c7f8fc07"), @("ref","bb576dc0"))) {
  $dir = "$T\$($par[0])"; New-Item -ItemType Directory -Force $dir | Out-Null
  git archive $par[1] | tar -x -C $dir
}

node "$T\scripts\montar.mjs" $T "$T\scripts\modo-fisica.js"
node --expose-gc "$T\scripts\consertos.mjs" "$T\M" "$T\ref" | Out-File -Encoding utf8NoBOM "$T\saida\consertos.json"
node "$T\scripts\fatia-max.mjs" $T "$T\saida\fatia-max.json"
node "$T\scripts\rodar.mjs" $T controles
node "$T\scripts\rodar.mjs" $T celulas
node "$T\scripts\rodar.mjs" $T fisica
node "$T\scripts\rodar.mjs" $T ciclos
node "$T\scripts\tempos.mjs" $T "$T\saida\tempos-node.json"
```

---

## 2. Medida no Chrome do arc (pronto e ensaiado)

O roteiro completo para a liderança rodar no Chrome do arc (partindo de `origin/aud/n173` `8e353416`, com `V = d0b95eca`, `B = 1ef7ecd0`, `N = c7f8fc07` e controles `I`/`A`/`X`, CPU 4× freada **antes** do clique em Testar nas duas perguntas, cabendo em ≤ 60 min) está pronto e ensaiado em [`bancada/e177/chrome/`](chrome/).

Siga os comandos exatos em [`bancada/e177/chrome/RODAR.md`](chrome/RODAR.md).
