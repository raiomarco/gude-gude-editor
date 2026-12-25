# E177 — Grade fina adiada sem `pr/passo-js` (`v297/grade-magra`)

Reimplementação de «Começa a corrida do Testar sem esperar a grade fina» sem carregar o código de `origin/pr/passo-js` (`GradePlana`, `marcarAtalhosDasCelulas`, `atalhosValidosNoPasso` e buffers reusados).

## Commits e linhas

| Referência | SHA | Descrição |
|---|---|---|
| `v2.97` | `d0b95eca` | Referência de física |
| Base dos 3 PRs | `1ef7ecd0` | Mescla de `origin/pr/grade-fina` (`77b641cd`) + `origin/pr/grade-laco` (`bf8bbd76`) + `origin/pr/preparar-pista` (`51c4cf88`) |
| Só folga (passo 1) | `315cd7ec` | Grade adiada linha a linha na folga + caminho Safari + cancelamento + recomeço após erro (`+76/−8` sobre `1ef7ecd0`) |
| **`v297/grade-magra` (final)** | **`4aa12c89`** | Acima + confirmação sob demanda da célula visitada (`+97/−12` sobre `1ef7ecd0`) |
| Atual `origin/pr/grade-adiada` | `09f9820c` | Versão anterior com `pr/passo-js` (`+858/−183` sobre `v2.97`) |

Comparação de tamanho:

- **Acima da base dos 3 PRs (`1ef7ecd0..4aa12c89`)**: **`+97/−12`** (`externo.js` `+34/−1`, `fisica.js` `+63/−11`).
- **Acima da `v2.97` (`d0b95eca..4aa12c89`)**: **`+422/−111`** contra **`+858/−183`** da `origin/pr/grade-adiada` (`09f9820c`) — menos da metade das linhas somadas, sem o bloco de `pr/passo-js`.

## Sobre a piora na Tudo Caro (1.000 bolinhas, CPU 4×)

- **Por que garantir mínimo por quadro não resolveu**: sem `pr/passo-js`, `celulas.valores` é a única estrutura da grade. Em 600–1.200 passos na Tudo Caro com 1.000 bolinhas, as bolinhas tocam ~0,8% das células (`9.572` de `1.195.904`). Reservar ~2 ms por quadro (0,5 ms em Node a cada 2 passos) para preencher a pista inteira ainda paga ~84 ms em Node (~335 ms em 4×) preenchendo ~99% de células que ninguém visita.
- **Solução escolhida (`4aa12c89`, `+25/−8` sobre `315cd7ec`)**: quando uma bolinha consulta uma célula ainda não confirmada (`!c.feitas[k]`), `confirmarCelula` grava o resultado exato em `c.valores[k]` antes de marcar `c.feitas[k] = 1` (limitado a `CELULAS_POR_PASSO = 250` por passo para não criar travada). Quando o preenchimento na folga termina, `c.feitas` vira `null`. O resultado da física não depende de quando a grade enche.
- **Dimensionamento em Node** (`dados/tempos-node.json`, AMD Ryzen 9 9950X3D, Node v26.12.1, `BelowNormal`, mediana de 5 tomadas intercaladas, 1.200 passos, assinatura idêntica nos 6 braços):
  - **Montagem**: Tudo Caro `127,7 → 38,9 ms` (`encherInteira` `83,8 ms`); Maratona (`cima4`) `118,1 → 33,9 ms` (`84,5 ms`); Longa `188,5 → 35,5 ms` (`139,3 ms`); Roletas `131,8 → 58,8 ms` (`92,2 ms`); Diagonal 602 `141,6 → 38,7 ms` (`113,5 ms`).
  - **Tudo Caro 1.000 bolinhas (passos 181–1200, mediana)**: `cheia` `4,527 ms` (`cheia2` A/A `4,514 ms`), `meia-M` `4,518 ms`, **`vazia-M` `4,541 ms` (+0,3%, dentro do ruído A/A)** contra **`vazia-E1` (só folga) `4,724 ms` (+4,4%)**. Total de 1.200 passos: `5.015,0 ms` (`vazia-M`) contra `5.005,7 / 4.967,9 ms` (`cheia / cheia2`) e `5.204,0 ms` (`vazia-E1`).
  - **Maratona (`cima4`) 1.000 bolinhas (passos 181–1200)**: `cheia` `4,081 ms` (`cheia2` `4,006 ms`), `meia-M` `4,094 ms`, **`vazia-M` `4,189 ms` (+2,6%)** contra **`vazia-E1` `4,399 ms` (+7,8%)**.
  - **200 e 30 bolinhas (Tudo Caro e `cima4`)**: `vazia-M` fica a ≤2,2% de `cheia` nos passos 181–1200 e zera quase todo o custo extra da `vazia-E1`.
  - A confirmação definitiva da piora (451 vs 481 passos em 20 s) e do ganho de abertura (827 → ~439 ms) depende da medida da liderança no Chrome em CPU 4× (ver [RODAR.md](RODAR.md)).

## Provas em Node (versão final `4aa12c89`)

Todos os arquivos de saída individuais gravados por processo estão em `dados/registros.tgz`, com os resumos em `dados/resumo-*.json` e `dados/consertos.json`.

| Prova | Rodados | Iguais / OK | Controles acusados | Observações |
|---|---:|---:|---|---|
| Consertos e Safari (`consertos.mjs`, `--expose-gc`) | 9 | 9/9 OK | — | Cancelar com/sem `requestIdleCallback` (0 vivas, 0 sobras), trocar `sim`, grade real igual à síncrona e `feitas=null`, 2 erros no meio retomando na 3ª vez, sair no meio e recomeçar, pista sem zonas |
| Célula a célula (`celulas:M`, 22 pistas) | 22 | 22/22 IGUAL | 5/5 mutantes (`m-zona`, `m-piso`, `m-vizinha`, `m-preencher`, `m-linha`) em `cima1` | `11.440.696` células conferidas e confirmadas; `feitas=null` no fim |
| Física 8 referências — `cheia` | 57 | 57/57 IGUAL | `m-preencher` 11/19 DIF | `118.648` passos iguais à `v2.97` |
| Física 8 referências — `sorteio` (sem. 41) | 57 | 57/57 IGUAL | `m-preencher` 6/19 DIF; `m-zona` 9/19 DIF | `5.584` vazia, `100.801` parcial, `12.263` cheia, `22` quedas parciais, `412.527` confirmadas |
| Física 8 referências — `nunca` | 57 | 57/57 IGUAL | `m-zona` 10/19, `m-piso` 5/19, `m-vizinha` 9/19 DIF | `118.648` vazia, `732` quedas parciais, `534.361` confirmadas |
| Ciclos 22 pistas — `cheia` | 22 | 22/22 IGUAL | `m-preencher` 4/4 DIF | `197` corridas, `82.740` comparações bit a bit, `76` quedas |
| Ciclos 22 pistas — `sorteio` (sem. 1) | 22 | 22/22 IGUAL | `m-preencher` 4/4 DIF; `m-zona` 4/4 DIF | `38.790` passos parciais, `34` quedas parciais, `42` recomeços parciais, `168.600` confirmadas |
| Ciclos 22 pistas — `nunca` | 22 | 22/22 IGUAL | `m-zona` 4/4 DIF | `65.355` passos parciais, `59` quedas parciais, `66` recomeços parciais, `206.321` confirmadas |

### Em qual modo cada erro plantado NÃO pode aparecer

- `m-zona`, `m-piso`, `m-vizinha` (estragam `confirmarCelula`): **não podem aparecer em `cheia`**, porque com `adiarCelulas: false` a grade nasce cheia com `c.feitas = null` e `confirmarCelula` nunca é chamada.
- `m-preencher` (estraga `preencherLinha`): **não pode aparecer em `nunca`**, porque no modo `nunca` o preenchimento em fatias (`completarCelulas` / `preencherLinha`) nunca roda.
- `m-linha` (pula a última linha de cada bloco nas etapas da fila): **não pode aparecer em nenhum modo da física (`cheia`, `sorteio`, `nunca`)**, porque célula que fica em `0` cai na conta exata e mantém a física idêntica; só aparece na conferência célula a célula (`celulas`).

## O que NÃO foi provado aqui

- Medida em navegador real (Chrome em CPU 4× e 1× no arc): ganho de abertura (`827 → ~439 ms`) e eliminação da piora de `451 vs 481` passos em 20 s na Tudo Caro.
- Safari real (o caminho sem `requestIdleCallback` foi provado em Node simulando o relógio de `requestAnimationFrame` e `setTimeout`, sem WebKit real).
- Imagem / pixels renderizados no navegador (2D e 3D).
- Modo Batalha (a grade adiada só liga no `Testar` / `externo.js`).
- Mescla desta branch com `origin/pr/worker-testar` ou outras branches fora da base de 3 PRs.
