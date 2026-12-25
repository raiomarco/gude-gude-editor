# E177 — Como rodar (Node) e o que trocar na `origin/aud/n173` (Chrome)

## 1. Reproduzir as provas em Node (PowerShell 7, sem navegador)

A pasta de trabalho `$T` fica fora do repositório (ex.: `$env:TEMP\e177-provas`). O executor (`rodar.mjs`) roda em prioridade `BelowNormal`, com teto de **4 processos** simultâneos, grava um arquivo próprio por processo e para automaticamente antes das 05h40 (janela de silêncio do arc).

```powershell
$T = "$env:TEMP\e177-provas"
New-Item -ItemType Directory -Force "$T\scripts","$T\saida" | Out-Null
Copy-Item bancada\e177\* "$T\scripts\" -Exclude dados,README.md,RODAR.md

# Extrai as árvores das 4 revisões + bancada-2.97
foreach ($par in @(@("V","d0b95eca"), @("B","1ef7ecd0"), @("E1","315cd7ec"), @("M","4aa12c89"), @("ref","bb576dc0"))) {
  $dir = "$T\$($par[0])"; New-Item -ItemType Directory -Force $dir | Out-Null
  git archive $par[1] | tar -x -C $dir
}

node "$T\scripts\montar.mjs" $T "$T\scripts\modo-fisica.js"
node --expose-gc "$T\scripts\consertos.mjs" "$T\M" "$T\ref" | Out-File -Encoding utf8NoBOM "$T\saida\consertos.json"
node "$T\scripts\rodar.mjs" $T controles
node "$T\scripts\rodar.mjs" $T celulas
node "$T\scripts\rodar.mjs" $T fisica
node "$T\scripts\rodar.mjs" $T ciclos
node "$T\scripts\tempos.mjs" $T "$T\saida\tempos-node.json"
```

---

## 2. O que a liderança precisa trocar em `origin/aud/n173` para medir a E177 no Chrome

A medida que decide é da liderança, no Chrome do arc, reaproveitando a infraestrutura de `origin/aud/n173` (`df2fba8d`, pasta `bancada/n173/`, já pronta com régua, fila `carga-arc`, Chrome isolado por tomada, blocos espelhados e `decidir.mjs`).

Diferente da N173 (que só mede corrida com CPU freada *depois* da montagem), a E177 tem **duas perguntas**:
1. **Abertura (ganho esperado `827 → ~439 ms`)**: maior travada desde o clique em Testar até o 1º quadro/corrida (CPU 4× ligada **antes** do clique em Testar).
2. **Corrida na Tudo Caro 1.000 bolinhas, CPU 4×, 20 s (piora antiga `451` vs `481` passos)**: passos andados em 20 s e física por passo no mesmo trecho, começando a corrida com a grade vazia/enchendo.

Abaixo estão exatamente as mudanças arquivo por arquivo em `bancada/n173/`:

### 2.1 `roletas/comum.mjs`

1. **Trocar `REFS`**:
   ```js
   const B = "1ef7ecd0";   // base: grade-fina + grade-laco + preparar-pista sobre v2.97
   export const REFS = {
     B,
     N: "4aa12c89",        // v297/grade-magra (final, com confirmação sob demanda)
     E: "315cd7ec",        // opcional: só folga, para confirmar o ganho da confirmação no Chrome
     I: B, A: B, X: B,
   };
   ```
2. **Trocar o ponto dos erros plantados (`VARRER` → `PASSO`)**:
   - A E177 não mexe em `varrerPasRapidas`. Troque a âncora `VARRER` por `export function passo(sim) {\n` (existe igual em `B`, `E` e `N`), mantendo a mesma mecânica de `A` (atraso ocupado com `globalThis.ATRASO_MS`) e `X` (empurra uma bolinha viva `+0.001` no passo `100` e marca `globalThis.TORTA = true`).
   - Ajuste `atrasoMs(cpu)` para ficar abaixo da piora antiga que queremos ser capazes de acusar: na Tudo Caro 1.000 em 4×, `451` vs `481` passos em 20 s equivale a ~`2,7 ms/passo` de diferença (e na confirmação sob demanda, queremos detectar ≥`0,8 ms/passo`); use `cpu > 1 ? 1.0 : 0.3` (em vez de `2 : 0.4`).
3. **Sonda da grade em `sondarExterno(s)`**:
   - As 6 trocas atuais de `sondarExterno` (`criarSimulacao`, `teste.sim = sim`, `passo(sim)`, `medirLentidao`, `if (!teste.rodando)`, `desenharQuadroDoTeste`) encaixam sem erro em `1ef7ecd0`, `315cd7ec` e `4aa12c89` — **conferido** contra os arquivos reais da `v297/grade-magra`.
   - Para registrar também quando a grade termina de encher na corrida (opcional, mas útil para diagnóstico), adicione na `sondarExterno` (somente quando `s.includes("else pararDePreencher = null;")` existir, ou seja, em `N` e `E`):
     - trocar `else pararDePreencher = null;` por `else { pararDePreencher = null; S.marca("gradeCheia"); }`.
4. **Suporte a 3D / checkpoint em `abrir(...)` (só se incluir o lote de abertura `A4`)**:
   - O `abrir` de `n173/roletas/comum.mjs` fixa `[data-modo="simples"]` e não escolhe checkpoint. Se for medir abertura em 2D Início (Maratona 200, Tudo Caro 200 e 1.000) + 3D checkpoint (30 bolinhas), traga os 4 ajustes de `origin/aud/f143b:bancada/f143b/navegador/comum.mjs` em `abrir` (`modo: "2d" | "3d"`, `largada: "inicio" | "checkpoint"`).

### 2.2 `roletas/tempo.mjs`

1. **Trocar a checagem de prova vazia**:
   - Remova `if (r.casas !== (lado === "N" ? "por casa" : null))` (essa propriedade só existe no `pas-casas`, não na E177).
   - Em `S.montou(sim)`, grave `D.adiada = Boolean(sim.completarCelulas && sim.celulas?.feitas)` (e para `E`, `D.temFeitas = Boolean(sim.celulas?.feitas)`). No final da tomada, grave `D.terminouGrade = !sim.celulas?.feitas` e `D.confirmadas = sim.celulas?.feitas ? sim.celulas.feitas.reduce((a, b) => a + b, 0) : null`.
   - Valide:
     - em `B`, `I`, `A`, `X`: `r.adiada === false`;
     - em `N` (e `E`): `r.adiada === true`; e em `N`, se a grade não terminou antes do fim (`!r.terminouGrade`), exigir `r.confirmadas > 0`.
2. **PONTO CRÍTICO — Quando ligar `Emulation.setCPUThrottlingRate` e `PASSOS_ANTES`**:
   - No `n173/roletas/tempo.mjs`, o Chrome abre sem freio de CPU, clica em Testar, roda `PASSOS_ANTES = 60` passos e só então liga `setCPUThrottlingRate`.
   - **Se mantiver isso na E177, o teste fica cego para a piora**: sem freio de CPU durante a montagem + 60 passos, o `requestIdleCallback` enche quase toda a grade fina antes de Largar, e `N` vira `cheia` antes da corrida começar.
   - **O que mudar**:
     - Ligar `await (await ctx.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpu })` **antes** de clicar em `#ed-testar` (igual a `origin/aud/f143b:bancada/f143b/navegador/tempo.mjs`).
     - Usar `PASSOS_ANTES = 0` (clicar em Largar logo que o 1º quadro pintar, sem esperar 60 passos em marcha lenta, ou `espera = 0` como na F143b) e `segundos = 20` para comparar direto com `451` vs `481` passos em 20 s.
     - Se quiser medir **abertura + corrida na mesma tomada**, adicione `PerformanceObserver` de `longtask` e os registros de `marcas.clique`, `marcas.lido` (1º pixel pintado) e `maior intervalo desde o clique (ms)` exatamente como em `origin/aud/f143b:bancada/f143b/navegador/tempo.mjs` (linhas 60–90).

### 2.3 `lotes.mjs`

- Remova `giro`, `GC`, `G` e `TOMADA_DO_GIRO`.
- Ajuste `SEG = { "4": 20, "1": 10 }` (e `CHROME` considerando que, com CPU 4× antes do clique, a montagem síncrona da `B` na Tudo Caro leva ~1,5 s e o Chrome ~3,4 s → ~6 s por tomada).
- Lotes sugeridos (na ordem):
  - `C4`: controles `BIA` na Tudo Caro 1.000 bolinhas, CPU 4×, 20 s (6 blocos) — valida ruído e poder para acusar `A` (`+1 ms/passo`) e `X` (física torta no ensaio).
  - `T4`: `BN` (ou `BEN` para provar o salto de `315cd7ec` para `4aa12c89` no Chrome) na Tudo Caro 1.000 e Maratona (`cima4`) 1.000, CPU 4×, 20 s (6 blocos; se quiser margem maior, 12 na Tudo Caro).
  - `A4`: abertura em 2D Início (Maratona 200, Tudo Caro 200) e 3D checkpoint (`tudo-caro` 30), `BN`, CPU 4× antes do clique, 3 s de corrida (6 blocos) — confirma o ganho de `827 → ~439 ms` até o 1º quadro / corrida.
  - `C1` / `T1` (opcional, CPU 1×, 10 s, 6 blocos) — se sobrar tempo na janela.

### 2.4 `decidir.mjs` e `teste-decidir.mjs`

- Remova o grupo `giro` de `MEDIDAS` e `GRUPOS`.
- Em `MEDIDAS`:
  - Para os lotes de corrida (`C4`, `T4`, `C1`, `T1`): manter `física por passo, mesmo trecho (ms)` como medida que decide, junto com `passos andados` (em 20 s), `passos por quadro`, `intervalo mediano (ms)` e `intervalo P95 (ms)`.
  - Para o lote de abertura (`A4`): usar `maior intervalo desde o clique (ms)` como medida que decide, junto com `clique até o 1º quadro (ms)` e `montagem da simulação (ms)`.
- Mantenha sem mudar a regra estatística pré-registrada (`bloco espelhado`, `ruído`, `minimo(n)`, checagem de assinatura de física a cada 60 passos e controles `I`/`A` obrigatórios).
- Atualize `teste-decidir.mjs` para os novos nomes de lote/grupo antes de rodar.

### 2.5 `conferir.mjs`, `lote.ps1` e `ensaio.json`

- `conferir.mjs`:
  - Remova as linhas de `giro`.
  - Troque a checagem `git("diff", "--name-only", B, N) === "fisica.js"` por `["externo.js", "fisica.js"].join("\n")` (a `v297/grade-magra` altera `externo.js` e `fisica.js`, nada mais).
  - Valide que as sondas e `PLANTADO` entram limpas em `B`, `N`, `E`, `I`, `A`, `X` e passam no `node --check --input-type=module -`.
- `lote.ps1` e `ensaio.json`:
  - Troque os caminhos `bancada/n173` → `bancada/e177` (ou o nome do experimento de Chrome que a liderança abrir), pasta local `gude-e177` e `git fetch` trazendo `v297/grade-magra` (e `origin/pr/grade-fina`, `origin/pr/grade-laco`, `origin/pr/preparar-pista` caso precise da base `1ef7ecd0` — `v297/grade-magra` já carrega `1ef7ecd0` e `315cd7ec` no histórico!).
  - No `ensaio`, troque `roletas-BX-tudo-caro-4x-fisica` para usar as novas `REFS` e confira `ensaio-fisica-torta` passando antes da parte 1.
