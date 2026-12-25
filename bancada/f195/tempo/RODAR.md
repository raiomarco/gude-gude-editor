# F195 no Chrome do arc (`v297/camada-ja`)

Mede o tempo do clique em **Testar** até o **1º quadro** e até a **simulação pronta**, na **1ª e 2ª aberturas** (mesmo Chrome), com a **CPU freada ANTES do clique** (`4x` e `1x`), em `cima1` e `tudo-caro`, **com placa** (`placa`) e **sem placa** (`software`), sobre `v2.97` pura (`d0b95eca`) e sobre `integracao-32` (`d9377623`).

- **Braços:**
  - `V` = `v2.97` pura (`d0b95eca`)
  - `C` = `v297/camada-ja` sobre `V` (`615d0538`)
  - `B` = `origin/aud/integracao-32` (`d9377623`)
  - `M` = `v297/camada-ja` mesclada em `B` (`4ac3110c`)
- **Controles (em `cima1`, um por motor × CPU — evita o ruído de ~25 s da montagem completa de `tudo-caro` na `v2.97` em 4×):**
  - `I` = igual a `V` (mede o ruído e invalida se acusar diferença)
  - `A` = `V` + atraso plantado no 1º `desenharSimples` de cada abertura (`+120 ms` em `4x`, `+40 ms` em `1x`)
- **Medidas que decidem (`*`):**
  1. `1ª: clique até 1º quadro (ms)` — **acusa piora** se montar a camada no 1º quadro atrasar a 1ª aparição da pista
  2. `1ª: clique até simulação pronta (ms)` — 1º quadro pintado já com `teste.sim` e botão Largar liberado
  3. `2ª: clique até 1º quadro (ms)` — após Voltar ao editor e clicar em Testar de novo
  4. `2ª: clique até simulação pronta (ms)`
- **Regra de decisão pré-registrada** (escrita antes de qualquer medição de tempo): [decidir.mjs](decidir.mjs). Não mude depois de ver dado.

## Comandos, na ordem (PowerShell 7, no arc)

A reserva do arc tem de estar em nome da GUDE. `$t` é a **sua** thread e `$ate` a hora de parar (sem `-Ate`, para às 08h05). Entre 01h30 e 05h00, passe `-Exclusiva`; depois das 05h00, tire `-Exclusiva`.

**1. Preparar a pasta local:**

```powershell
$t = '<a sua thread>'; $ate = '08:05'
git init -b f195-dados C:\Users\mbenl\gude-f195; Set-Location C:\Users\mbenl\gude-f195
git remote add origin https://github.com/raiomarco/gude-gude-editor
git fetch --no-tags origin aud/f195 v297/camada-ja 42702a83
git reset --hard origin/aud/f195
node bancada/f195/tempo/conferir.mjs        # tem de terminar em PRONTO
node bancada/f195/tempo/teste-decidir.mjs   # 10 testes passaram
node bancada/f195/tempo/lotes.mjs           # confere os lotes e os tetos <= 60 min
```

**2. Ensaio rápido de funcionamento (~4 min, opcional):**

```powershell
pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote ensaio -Thread $t -Ate $ate -Iniciar
Get-Content bancada/f195/tempo/ensaio/ensaio.FIM
```

**3. Rodar os lotes definitivos (duas metades <= 55 min cada, ou 4 lotes menores de 20–31 min):**

```powershell
# Opção A: com placa (~48 min), depois sem placa (~53 min)
pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote placa -Thread $t -Ate $ate -Iniciar
Get-Content bancada/f195/tempo/dados/placa.log -Tail 5
Get-Content bancada/f195/tempo/dados/placa.FIM
node bancada/f195/tempo/decidir.mjs

pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote software -Thread $t -Ate $ate -Iniciar
Get-Content bancada/f195/tempo/dados/software.log -Tail 5
Get-Content bancada/f195/tempo/dados/software.FIM
node bancada/f195/tempo/decidir.mjs

# Opção B: 4 lotes menores (placa4x 28 min, placa1x 20 min, software4x 31 min, software1x 22 min)
pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote placa4x -Thread $t -Ate $ate -Iniciar
pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote placa1x -Thread $t -Ate $ate -Iniciar
pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote software4x -Thread $t -Ate $ate -Iniciar
pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote software1x -Thread $t -Ate $ate -Iniciar
node bancada/f195/tempo/decidir.mjs
```

- **Retomar:** repita o mesmo comando; unidade já gravada sai como `PULOU`.
- **Repetir controle reprovado (uma vez só, +6 blocos = 12):**
  ```powershell
  pwsh -NoProfile -File bancada/f195/tempo/lote.ps1 -Lote CP4 -Blocos 6 -DeBloco 7 -Thread $t -Ate $ate -Iniciar
  # (ou CP1, CS4, CS1)
  ```
- **Enviar os dados** (o lote já faz commit local em `f195-dados`):
  ```powershell
  git push origin HEAD:refs/heads/aud/f195-dados
  ```

## Lotes previstos

| Parte | Lotes incluídos | O que mede | Unidades | Previsto |
|---|---|---|---:|---:|
| `placa4x` | `CP4`, `PP4`, `PM4` | Com placa, CPU 4×: controle `VIA` (`cima1`) + `VC` e `BM` (`cima1`, `tudo-caro`) | 30 | 30 min |
| `placa1x` | `CP1`, `PP1`, `PM1` | Com placa, CPU 1×: controle `VIA` (`cima1`) + `VC` e `BM` (`cima1`, `tudo-caro`) | 30 | 20 min |
| `software4x` | `CS4`, `PS4`, `SM4` | Sem placa, CPU 4×: controle `VIA` (`cima1`) + `VC` e `BM` (`cima1`, `tudo-caro`) | 30 | 33 min |
| `software1x` | `CS1`, `PS1`, `SM1` | Sem placa, CPU 1×: controle `VIA` (`cima1`) + `VC` e `BM` (`cima1`, `tudo-caro`) | 30 | 21 min |
| `placa` | `placa4x + placa1x` | Tudo com placa | 60 | 50 min |
| `software` | `software4x + software1x` | Tudo sem placa | 60 | 54 min |

## Como ler

- **Prova não-vazia:** toda tomada de `C` e `M` exige `primeiroQuadroCamada === true` na 1ª e na 2ª abertura; `V`, `I`, `A` e `B` exigem `primeiroQuadroCamada === false`. Se falhar, a tomada aborta com `PROVA VAZIA`.
- **1º quadro vs simulação pronta:** se `1ª: clique até 1º quadro (ms)` ou `2ª: clique até 1º quadro (ms)` der **PIORA**, a mudança atrasou a aparição inicial da pista porque montou a camada antes — mesmo que `simulação pronta` melhore.
- **2ª abertura na `v2.97` (`VC`):** como o Rapier já está carregado, `recomecar()` monta `teste.sim` antes do 1º quadro, então `1º quadro` e `simulação pronta` coincidem no mesmo quadro. Na `integracao-32` (`BM`), o Worker sobe de forma assíncrona nas duas aberturas, então `1º quadro` e `simulação pronta` continuam separados.
