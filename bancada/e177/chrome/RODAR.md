# E177 no Chrome do arc (<= 60 min)

Partindo de `origin/aud/n173` (`8e353416`), mede as duas perguntas da grade adiada magra **com a CPU 4× freada ANTES do clique em Testar**:

- **Braços:** `V` = `v2.97` pura (`d0b95eca`), `B` = base dos 3 PRs (`1ef7ecd0`), `N` = `v297/grade-magra` (`c7f8fc07`).
- **Controles (sobre `B`):** `I` = igual; `A` = atraso plantado (`+200 ms` em `criarMundo` na abertura; `+1,5 ms/passo` em `passo` na corrida); `X` = física torta (`+1 mm` no passo `100`).
- **Pergunta 1 — Abertura (`abertura`, CPU 4× antes do clique, 200 bolinhas, 3 s):** `clique até o 1º quadro (ms)` (decide), `maior intervalo desde o clique (ms)`, `montagem da simulação (ms)`, `Largar (ms)`.
- **Pergunta 2 — Corrida (`corrida`, CPU 4× antes do clique, 1.000 bolinhas, 20 s):** `física por passo, mesmo trecho (ms)` (decide), `passos andados` em 20 s (451 vs 481), `passos por quadro`, intervalos mediano e P95, `clique até o 1º quadro (ms)`.
- **Regra de decisão** escrita antes de medir em [decidir.mjs](decidir.mjs). Não mude depois de ver dado.

## Comandos, na ordem (PowerShell 7, no arc)

A reserva do arc tem de estar em nome da GUDE. `$t` é a sua thread e `$ate` a hora de parar (sem `-Ate`, para às 08h05). Entre 01h30 e 05h00, use `-Exclusiva`; depois das 05h00, tire `-Exclusiva`.

**1. Preparar a pasta local:**

```powershell
$t = '<a sua thread>'; $ate = '08:05'
git init -b e177-dados C:\Users\mbenl\gude-e177; Set-Location C:\Users\mbenl\gude-e177
git remote add origin https://github.com/raiomarco/gude-gude-editor
git fetch --no-tags origin aud/e177 v297/grade-magra 42702a83
git reset --hard origin/aud/e177
node bancada/e177/chrome/conferir.mjs        # tem de terminar em PRONTO
node bancada/e177/chrome/teste-decidir.mjs   # todos os testes passam
node bancada/e177/chrome/lotes.mjs           # confere os lotes e o teto <= 60 min
```

**2. Rodar os lotes (cabe em <= 60 min com `-Lote tudo`, ou em duas metades `controles` + `provas`):**

```powershell
# Opção A: controles primeiro (~23 min), conferir, depois provas (~34 min)
pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote controles -Thread $t -Ate $ate -Iniciar
Get-Content bancada/e177/chrome/dados/controles.FIM
node bancada/e177/chrome/decidir.mjs

pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote provas -Thread $t -Ate $ate -Iniciar
Get-Content bancada/e177/chrome/dados/provas.FIM
node bancada/e177/chrome/decidir.mjs

# Opção B: tudo numa tacada (~57 min)
pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote tudo -Thread $t -Ate $ate -Iniciar
Get-Content bancada/e177/chrome/dados/tudo.FIM
node bancada/e177/chrome/decidir.mjs
```

- **Repetir controle reprovado (uma vez só, +6 blocos = 12):**
  ```powershell
  pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote CA -Blocos 6 -DeBloco 7 -Thread $t -Ate $ate -Iniciar   # ou CC
  ```
- **Enviar os dados:**
  ```powershell
  git push origin HEAD:refs/heads/aud/e177-dados
  ```

## Lotes previstos (<= 60 min)

| Lote | O que mede | Blocos × tomadas |
|---|---|---|
| `CA` | Controles da abertura (`BIA`, `cima4`, 200 bolinhas, 3 s, CPU 4×) | 6 × 6 |
| `A4` | Abertura (`VBN`, `cima4` e `tudo-caro`, 200 bolinhas, 3 s, CPU 4×) | 6 × 6 × 2 |
| `CC` | Controles da corrida (`BIA`, `tudo-caro`, 1.000 bolinhas, 20 s, CPU 4×) | 6 × 6 |
| `T4` | Corrida de 20 s (`VBN`, `tudo-caro`, 1.000 bolinhas, 20 s, CPU 4×) | 6 × 6 |

*(Tempos exatos conferidos pelo ensaio no arc na seção abaixo, preenchida após o ensaio.)*
