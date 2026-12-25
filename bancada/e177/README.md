# E177 — Grade fina adiada sem `pr/passo-js` (`v297/grade-magra`)

Reimplementação de «Começa a corrida do Testar sem esperar a grade fina» sem carregar o código de `origin/pr/passo-js` (`GradePlana`, `marcarAtalhosDasCelulas`, `atalhosValidosNoPasso` e buffers reusados).

## Commits e linhas

| Referência | SHA | Descrição |
|---|---|---|
| `v2.97` | `d0b95eca` | Referência de física |
| Base dos 3 PRs | `1ef7ecd0` | Mescla de `origin/pr/grade-fina` (`77b641cd`) + `origin/pr/grade-laco` (`bf8bbd76`) + `origin/pr/preparar-pista` (`51c4cf88`) |
| Só folga (passo 1) | `315cd7ec` | Grade adiada linha a linha na folga + caminho Safari + cancelamento + recomeço após erro (`+76/−8` sobre `1ef7ecd0`) |
| Confirmação sob demanda (passo 2) | `4aa12c89` | Acima + confirmação sob demanda da célula visitada (`+97/−12` sobre `1ef7ecd0`) |
| **`v297/grade-magra` (final)** | **`c7f8fc07`** | Tira o wrapper `montarCelulas` (chama `iniciarCelulas` direto) e aclara comentários sobre «0» vs célula ainda não feita e limite `CELULAS_POR_PASSO` |
| Atual `origin/pr/grade-adiada` | `09f9820c` | Versão anterior com `pr/passo-js` (`+858/−183` sobre `v2.97`) |

Comparação de tamanho:

- **Acima da base dos 3 PRs (`1ef7ecd0..c7f8fc07`)**: **`+95/−15`** (`externo.js` `+34/−1`, `fisica.js` `+61/−14`; saldo `+80`, menor que os `+97/−12` / saldo `+85` de `4aa12c89`).
- **Acima da `v2.97` (`d0b95eca..c7f8fc07`)**: **`+418/−112`** contra **`+858/−183`** da `origin/pr/grade-adiada` (`09f9820c`) — menos da metade das linhas somadas, sem o bloco de `pr/passo-js`.

## Sobre a piora na Tudo Caro (1.000 bolinhas, CPU 4×) e o custo com grade cheia

- **Por que garantir mínimo por quadro não resolveu**: sem `pr/passo-js`, `celulas.valores` é a única estrutura da grade. Em 600–1.200 passos na Tudo Caro com 1.000 bolinhas, as bolinhas tocam ~0,8% das células (`9.572` de `1.195.904`). Reservar ~2 ms por quadro para preencher a pista inteira ainda paga ~105 ms em Node (~420 ms em 4×) preenchendo ~99% de células que ninguém visita.
- **Solução (`c7f8fc07`)**: quando uma bolinha consulta uma célula ainda não feita (`!c.feitas[k]`), `confirmarCelula` grava o resultado exato em `c.valores[k]` antes de marcar `c.feitas[k] = 1` (limitado a `CELULAS_POR_PASSO = 250` por passo). Quando o preenchimento na folga termina, `c.feitas` vira `null`. Erro dentro do callback de folga não reagenda nova tentativa: a corrida segue com confirmação sob demanda.
- **Dimensionamento em Node com a base `1ef7ecd0` isolada** (`dados/tempos-node.json`, AMD Ryzen 9 9950X3D, Node v26.12.1, `BelowNormal`, mediana de 5 tomadas intercaladas, 1.200 passos, assinatura idêntica nos 7 braços):
  - **Montagem (`base-B` → `criarSync` → `criarAdiado`)**: Tudo Caro `199,2 → 164,9 → 46,2 ms` (`encherInteira` `104,7 ms`); Maratona (`cima4`) `176,4 → 167,5 → 42,4 ms` (`114,3 ms`); Longa `208,2 → 182,4 → 43,2 ms` (`156,3 ms`); Roletas `168,8 → 155,5 → 56,8 ms` (`106,4 ms`); Diagonal 602 `184,3 → 134,0 → 34,8 ms` (`108,6 ms`).
  - **Tudo Caro 1.000 bolinhas (passos 181–1200, mediana)**: `base-B` `4,728 ms`, `cheia-M` `4,755 ms` (+0,6%), `cheia-M2` (A/A) `4,748 ms` (+0,4%), `meia-M` `4,835 ms`, **`vazia-M` `4,795 ms` (+1,4% sobre `base-B`, +0,8% sobre `cheia-M`)** contra **`vazia-E1` (só folga) `4,928 ms` (+4,2% sobre `base-B`)**. Total de 1.200 passos: `base-B` `5.303,3 ms`, `cheia-M` `5.337,4 ms`, `cheia-M2` `5.324,0 ms`, `vazia-M` `5.383,1 ms`, `vazia-E1` `5.538,9 ms`.
  - **Maratona (`cima4`) 1.000 bolinhas (passos 181–1200)**: `base-B` `3,611 ms`, `cheia-M` `3,663 ms` (+1,4%), `cheia-M2` `3,690 ms` (+2,2%, ruído A/A `0,7%`), `meia-M` `3,684 ms`, **`vazia-M` `3,683 ms` (+2,0% sobre `base-B`, +0,5% sobre `cheia-M`)** contra **`vazia-E1` `3,884 ms` (+7,6% sobre `base-B`)**.
  - **200 e 30 bolinhas (Tudo Caro e `cima4`, passos 181–1200)**: `cheia-M` fica de `−4,5%` a `+0,9%` de `base-B`; `vazia-M` fica de `−0,1%` a `+1,3%` de `base-B` (contra `+6,2%` a `+13,2%` na `vazia-E1`).
  - **Duração máxima de uma fatia (`fatia-max.mjs`, `dados/fatia-max.json`, 5 passagens × 22 pistas)**: a pista mais larga é **`longa`** (`249` blocos numa faixa `by`, `18.844` blocos, `1.785` fatias), com a fatia mais lenta na mediana das 5 passagens em **`0,634 ms`** (`p99 = 0,493 ms`; máximo por passagem incluindo GC: `1,685 ms` mediano / `2,086 ms` absoluto). Em seguida: `tudo-caro` `0,416 ms` (`173` blocos/faixa), `funis` `0,277 ms` (`240`), `roletas` `0,276 ms` (`244`), `canhoes-198` `0,202 ms` (`121`), `cima4` `0,069 ms` (`123`). Bem abaixo de 4 ms (~6× de folga); não precisa quebrar linha ao meio.
  - A confirmação definitiva da piora (451 vs 481 passos em 20 s) e do ganho de abertura (827 → ~439 ms) depende da medida da liderança no Chrome em CPU 4× (roteiro pronto e ensaiado em [`chrome/`](chrome/)).

## Provas em Node (versão final `c7f8fc07`)

Todos os arquivos de saída individuais gravados por processo estão em `dados/registros.tgz`, com os resumos em `dados/resumo-*.json`, `dados/consertos.json`, `dados/fatia-max.json` e `dados/tempos-node.json`.

| Prova | Rodados | Iguais / OK | Controles acusados | Observações |
|---|---:|---:|---|---|
| Consertos e Safari (`consertos.mjs`, `--expose-gc`) | 9 | 9/9 OK | — | Cancelar com/sem `requestIdleCallback` (0 vivas, 0 sobras), trocar `sim`, grade real igual à síncrona e `feitas=null`, 2 erros no meio retomando na 3ª vez, sair no meio e recomeçar, pista sem zonas |
| Fatia máxima (`fatia-max.mjs`, 22 pistas × 5) | 22 | 22/22 < 4 ms | — | Mais larga: `longa` (`249` blocos/faixa), fatia mais lenta **`0,634 ms`** (`p99 = 0,493 ms`) |
| Célula a célula (`celulas:M`, 22 pistas) | 22 | 22/22 IGUAL | 5/5 mutantes (`m-zona`, `m-piso`, `m-vizinha`, `m-preencher`, `m-linha`) em `cima1` | `11.440.696` células conferidas e confirmadas; `feitas=null` no fim |
| Física 8 referências — `cheia` | 57 | 57/57 IGUAL | `m-preencher` 11/19 DIF | `118.648` passos iguais à `v2.97` |
| Física 8 referências — `sorteio` (sem. 41) | 57 | 57/57 IGUAL | `m-preencher` 6/19 DIF; `m-zona` 9/19 DIF | `5.584` vazia, `100.801` parcial, `12.263` cheia, `22` quedas parciais, `412.527` confirmadas |
| Física 8 referências — `nunca` | 57 | 57/57 IGUAL | `m-zona` 10/19, `m-piso` 5/19, `m-vizinha` 9/19 DIF | `118.648` vazia, `732` quedas parciais, `534.361` confirmadas |
| Ciclos 22 pistas — `cheia` | 22 | 22/22 IGUAL | `m-preencher` 4/4 DIF | `197` corridas, `82.740` passos + `27.300` em 2ª sim (`110.040` comparações bit a bit), `0` parciais |
| Ciclos 22 pistas — `sorteio` (sem. 1) | 22 | 22/22 IGUAL | `m-preencher` 4/4 DIF (`601` passos 2 sims parciais); `m-zona` 4/4 DIF | `45.892` passos parciais (`c.feitas != null`), **`11.448` passos com 2 sims andando juntas com grade parcial**, `34` quedas parciais, `42` recomeços parciais, `168.600` confirmadas, `110.040` comparações |
| Ciclos 22 pistas — `nunca` | 22 | 22/22 IGUAL | `m-zona` 4/4 DIF | `49.755` passos parciais (`c.feitas != null`), **`11.700` passos com 2 sims andando juntas com grade parcial**, `59` quedas parciais, `66` recomeços parciais, `206.321` confirmadas, `110.040` comparações |

### Em qual modo cada erro plantado NÃO pode aparecer

- `m-zona`, `m-piso`, `m-vizinha` (estragam `confirmarCelula`): **não podem aparecer em `cheia`**, porque com `adiarCelulas: false` a grade nasce cheia com `c.feitas = null` e `confirmarCelula` nunca é chamada.
- `m-preencher` (estraga `preencherLinha`): **não pode aparecer em `nunca`**, porque no modo `nunca` o preenchimento em fatias (`completarCelulas` / `preencherLinha`) nunca roda.
- `m-linha` (pula a última linha de cada bloco nas etapas da fila): **não pode aparecer em nenhum modo da física (`cheia`, `sorteio`, `nunca`)**, porque célula que fica em `0` cai na conta exata e mantém a física idêntica; só aparece na conferência célula a célula (`celulas`).

## O que NÃO foi provado aqui

- Medida definitiva em navegador real (lotes completos no Chrome em CPU 4× no arc — roteiro pronto e ensaiado em [`chrome/`](chrome/), aguardando janela reservada da liderança).
- Safari real (o caminho sem `requestIdleCallback` foi provado em Node simulando o relógio de `requestAnimationFrame` e `setTimeout`, sem WebKit real).
- Imagem / pixels renderizados no navegador (2D e 3D).
- Modo Batalha (a grade adiada só liga no `Testar` / `externo.js`).
- Mescla desta branch com `origin/pr/worker-testar` ou outras branches fora da base de 3 PRs.
