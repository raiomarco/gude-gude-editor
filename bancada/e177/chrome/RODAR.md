# E177 no Chrome do arc (<= 60 min)

Partindo de `origin/aud/n173` (`8e353416`), mede as duas perguntas da grade adiada magra **com a CPU 4× freada ANTES do clique em Testar**:

- **Braços:** `V` = `v2.97` pura (`d0b95eca`), `B` = base dos 3 PRs (`1ef7ecd0`), `N` = `v297/grade-magra` (`c7f8fc07`).
- **Controles (sobre `B`):** `I` = igual; `A` = atraso plantado (`+200 ms` em `criarMundo` na abertura; `+1,5 ms/passo` em `passo` na corrida); `X` = física torta (`+1 mm` no passo `100`).
- **Pergunta 1 — Abertura (`abertura`, CPU 4× antes do clique, 200 bolinhas, 3 s):** `clique até o 1º quadro (ms)` (decide `*`), `maior intervalo desde o clique (ms)`, `montagem da simulação (ms)`, `Largar (ms)`.
- **Pergunta 2 — Corrida (`corrida`, CPU 4× antes do clique, 1.000 bolinhas, 20 s):** `física por passo, mesmo trecho (ms)` (decide `*`), `passos andados` em 20 s (451 vs 481), `passos por quadro`, intervalos mediano e P95, `clique até o 1º quadro (ms)`.
- **Regra de decisão** escrita antes de medir em [decidir.mjs](decidir.mjs). Não mude depois de ver dado.

## Comandos, na ordem (PowerShell 7, no arc)

A reserva do arc tem de estar em nome da GUDE; em nome de outra liderança, a fila `carga-arc` recusa. `$t` é a **sua** thread e `$ate` a hora de parar (sem `-Ate`, para às 08h05). Entre 01h30 e 05h00, passe `-Exclusiva`; depois das 05h00, tire `-Exclusiva`.

**1. Preparar a pasta local:**

```powershell
$t = '<a sua thread>'; $ate = '08:05'
git init -b e177-dados C:\Users\mbenl\gude-e177; Set-Location C:\Users\mbenl\gude-e177
git remote add origin https://github.com/raiomarco/gude-gude-editor
git fetch --no-tags origin aud/e177 v297/grade-magra 42702a83
git reset --hard origin/aud/e177
node bancada/e177/chrome/conferir.mjs        # tem de terminar em PRONTO
node bancada/e177/chrome/teste-decidir.mjs   # 13 testes passaram
node bancada/e177/chrome/lotes.mjs           # confere os lotes e o teto <= 60 min
```

**2. Rodar os lotes (cabe em 58 min com `-Lote tudo`, ou em duas metades `controles` + `provas`):**

```powershell
# Opção A: controles primeiro (~22 min), conferir, depois provas (~36 min)
pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote controles -Thread $t -Ate $ate -Iniciar
Get-Content bancada/e177/chrome/dados/controles.log -Tail 5
Get-Content bancada/e177/chrome/dados/controles.FIM
node bancada/e177/chrome/decidir.mjs

pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote provas -Thread $t -Ate $ate -Iniciar
Get-Content bancada/e177/chrome/dados/provas.log -Tail 5
Get-Content bancada/e177/chrome/dados/provas.FIM
node bancada/e177/chrome/decidir.mjs

# Opção B: tudo numa tacada (~58 min)
pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote tudo -Thread $t -Ate $ate -Iniciar
Get-Content bancada/e177/chrome/dados/tudo.FIM
node bancada/e177/chrome/decidir.mjs
```

- **Retomar:** repita o mesmo comando; unidade gravada sai como `PULOU`.
- **Repetir controle reprovado (uma vez só, +6 blocos = 12):**
  ```powershell
  pwsh -NoProfile -File bancada/e177/chrome/lote.ps1 -Lote CA -Blocos 6 -DeBloco 7 -Thread $t -Ate $ate -Iniciar   # ou CC
  ```
- **Enviar os dados** (o lote já faz commit local em `e177-dados`):
  ```powershell
  git push origin HEAD:refs/heads/aud/e177-dados
  ```

## Lotes previstos (58 min, calibrados pelo ensaio no arc)

| Parte | Lote | O que mede | Blocos × tomadas | Previsto |
|---|---|---|---:|---:|
| `controles` | **CA** | Controles da abertura (`BIA`, `cima4`, 200 bolinhas, 3 s, CPU 4×) | 6 × 6 | 6 min |
| `provas` | **A4** | Abertura (`VBN`, `cima4` e `tudo-caro`, 200 bolinhas, 3 s, CPU 4×) | 12 × 6 | 17 min |
| `controles` | **CC** | Controles da corrida (`BIA`, `tudo-caro`, 1.000 bolinhas, 20 s, CPU 4×) | 6 × 6 | 16 min |
| `provas` | **T4** | Corrida de 20 s (`VBN`, `tudo-caro`, 1.000 bolinhas, 20 s, CPU 4×) | 6 × 6 | 19 min |
| **Total** | **`tudo`** | `CA + A4 + CC + T4` (`controles` = 22 min, `provas` = 36 min) | **30 × 6** | **58 min** |

## Como ler

- **Quem decide** é a linha com `*`: `clique até o 1º quadro (ms)` na abertura e `física por passo, mesmo trecho (ms)` na corrida.
- **Intervalo entre quadros a 4×** pode subir quando a física fica mais barata (o Testar encaixa mais passos por quadro); `decidir.mjs` anota isso quando `passos andados` dá `GANHO`.
- **Prova não-vazia**: toda tomada de `N` exige `adiada === true` (e `confirmadas > 0` se a grade não terminou de encher); `V`, `B`, `I`, `A` e `X` exigem `adiada === false`.
- **Física igual**: assinaturas (x, y, giro de todas as bolinhas) a cada 60 passos têm de bater entre todas as tomadas da mesma pista e bolinhas; qualquer diferença aborta o bloco e invalida o caso.

## Ensaio no arc (25/12/2026, madrugada — funcionamento apenas, NÃO vale como medida)

Ensaiado no arc **sem janela** (headless Chrome `159.0.8154.113`, GPU `NVIDIA GeForce RTX 5090`, `canvas: enabled`), **1 tomada de cada braço**, rodando dentro do Job Object do `executor.ps1` (`BelowNormal`, afinidade `0xffffff`) e passando por `regua/ambiente.ps1` e `regua/verificar-processos.ps1`, **sem tocar a fila `carga-arc`** (que estava ocupada por outra liderança, com carga WSL de `~33%` de CPU durante o ensaio). **Os números abaixo não valem como resultado**; provam o roteiro, a placa, as sondas, os controles e calibram o teto de 60 min:

- **`conferir.mjs`**: `PRONTO` (todos os 4 commits, `diff B..N = externo.js + fisica.js`, sintaxe JS das sondas e erros plantados em todos os 6 braços, `tudo <= 60 min`, `ensaio.json`, `CHROMIUM`, `PLAYWRIGHT_CORE`).
- **`teste-decidir.mjs`**: `13 testes passaram`.
- **Abertura Maratona (`cima4`, `VBNIA`, 200 bolinhas, 3 s, CPU 4× antes do clique, 58 s)**: `V` `13.653 ms` (`mont 12.983 ms`), `B` `1.687 ms`, `N` `875 ms` (`mont 247 ms`, `adiada=true`, `469` confirmadas), `I` `1.178 ms`, `A` `1.445 ms`. Física idêntica nas 5 tomadas até passo 120.
- **Abertura Tudo Caro (`tudo-caro`, `VBN`, 200 bolinhas, 3 s, CPU 4× antes do clique, 50,8 s)**: `V` `14.171 ms` (`mont 13.393 ms`), `B` `1.500 ms` (`mont 740 ms`), `N` `1.011 ms` (`mont 262 ms`, `adiada=true`, `3.931` confirmadas). Física idêntica nas 3 tomadas até passo 120.
- **Controle de física torta (`tudo-caro`, `BX`, 1.000 bolinhas, 5 s, CPU 1×, 28,4 s)**: `ACUSADA: B1 e X1 se separam até o passo 120` (código 0).
- **Corrida Tudo Caro (`tudo-caro`, `VBNIA`, 1.000 bolinhas, 10 s, CPU 4× antes do clique, 97,5 s)**: `V` `341` passos (`23,64 ms/passo`, abertura `14.816 ms`), `B` `356` passos (`23,03 ms/passo`, abertura `1.410 ms`), `N` `342` passos (`23,78 ms/passo`, abertura `1.078 ms`, `adiada=true`, `7.815` confirmadas), `I` `344` passos (`23,52 ms/passo`), `A` `318` passos (`25,87 ms/passo`, atraso plantado visível). Física idêntica nas 5 tomadas até passo 300.
- **O que não entrou no ensaio** (só roda quando a liderança chamar `lote.ps1`): `carga-arc` de verdade, criação do processo oculto via WMI e os lotes completos de 6 blocos com a máquina quieta (`< 25%` CPU).
