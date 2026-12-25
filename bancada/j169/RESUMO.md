# J169: grade adiada + Worker do Testar (24/12/2026)

Junção em `v297/junta-grade-worker` (`5a65562c` = `09f9820c` + `origin/pr/worker-testar` `aee08f36`).

## Veredito

A receita serve. Seguida ao pé da letra, não precisou de nenhum passo a mais nem de correção.
O git deu 2 conflitos no `externo.js`; a chamada de `preencherNaFolga` e o cancelamento na saída entraram sozinhos.

## Onde o texto é ambíguo ou calado

1. «Com o Worker ligado, a grade continua sendo montada inteira antes.»
   Com `?worker=1` e o Worker falhando, o Testar cai na página e a grade **é adiada** (é o que o resto da receita manda, e está certo).
   Frase sugerida: «Enquanto a física roda no Worker, a grade é montada inteira antes; se o Testar cair na página, vale a grade adiada.»
2. «o `pararDePreencher?.()` continua na remontagem»: agora há duas remontagens (`montarSimulacaoDoTeste` e `recomecarNoWorker`).
   Basta a primeira. Por leitura do código, o caminho do Worker nunca tem preenchimento local pendente: toda queda para a página marca `workerIndisponivel`.
3. A receita não fala de `continuarBatalhaNaPagina`, que cria a simulação com `motor.opcoes` (grade inteira).
   Neste editor nada liga `sim.batalha`, então esse caminho não foi rodado.

## Como foi provado

`node bancada/j169/prova.mjs` (na raiz do repo). Extrai v2.97 (`d0b95eca`), cada PR e a junção, roda o `externo.js`, o `fisica.js`,
o `teste-no-worker.js`, o `teste-worker.js` e o Rapier reais. São simulados: DOM, relógio, `requestAnimationFrame`, `setTimeout`,
`requestIdleCallback`; o Worker é uma `worker_thread`; `desenho.js`, `editor.js`, `bolinhas.js` e `marca.js` são tocos.
Mesma semente, 600 passos, estado comparado a cada passo. O `bancada/worker.mjs` precisa de Chromium e não foi reaproveitado como roteiro.

Do Início são 200 bolinhas; do checkpoint são 30 (número fixo do editor). O checkpoint é um ponto do meio da pista, escolhido pelo roteiro,
na `cima4` e na `cima3`.

## Resultado: 60/60 casos iguais

| Caso | cima4 Início / checkpoint | cima3 Início / checkpoint |
|---|---|---|
| a. Worker desligado, grade cheia no meio da corrida | igual / igual | igual / igual |
| b. Worker ligado | igual / igual | igual / igual |
| c. Worker falha no passo 200 | igual / igual | igual / igual |
| c. Worker não abre | igual / igual | igual / igual |
| e. `a` sem `requestIdleCallback` | igual / igual | igual / igual |
| e. `c` (falha no meio) sem `requestIdleCallback` | igual / igual | igual / igual |

d. Recomeçar e Sair com pedido pendente (rAF, idle ou timeout): 36 casos (12 com Worker desligado, 24 depois da falha do Worker),
com e sem `requestIdleCallback`, só na `cima4` a partir do checkpoint. Nenhum pedido da simulação antiga ficou vivo, e a grade nova encheu certa.

«Igual» = contra a v2.97, o PR da grade e o PR do Worker (os PRs com Worker desligado como referência).
Nos casos `b`, posições e estado a cada passo; a assinatura do mundo do Worker (inclui velocidade) só no passo 608.

PRs sozinhos contra a v2.97, nos casos que cada um roda: nenhuma diferença. Nenhum defeito achado.

## Controles (13 plantios numa cópia da junção; todos acusados)

| Plantio | Acusou |
|---|---|
| uma célula errada na grade | 4/4 (só pela comparação da grade; as bolinhas não passam nela) |
| zonas erradas em toda a grade | 4/4 (estado difere no passo 244 no 1º exemplo) |
| sem cancelamento nenhum | 12/12 |
| sem `cancelAnimationFrame` | 6/12 |
| sem `cancelIdleCallback` | 4/12 |
| sem `clearTimeout` | 2/12 |
| sem `pararDePreencher` na remontagem | 6/12 |
| sem `pararDePreencher` na saída | 9/12 |
| sem `preencherNaFolga` | 4/4 |
| Worker desvia 1 bolinha em 1e-9 px no passo 300 | 4/4 |
| Worker recebe `adiarCelulas` | 4/4 |
| falha volta para o Worker | 8/12 (os 4 de «não abre» não passam por esse trecho) |
| reserva troca a semente | 6/12 |

Nos cancelamentos, a fração é esperada: cada fase do pedido só depende de um deles.

A primeira versão da prova **não** acusava a célula errada: a grade cheia de referência saía do mesmo código plantado.
A referência passou a ser a grade do PR da grade sem plantio.

## Sem prova

- Navegador de verdade (Chrome, Safari): tempo real do `requestIdleCallback`, Worker do navegador, desenho 2D e 3D.
- O conteúdo da grade dentro do Worker (só se conferiu que ele não recebe `adiarCelulas`).
- Batalha; outras sementes; corrida além de 600 passos; outras pistas.
- `d` na `cima3` e a partir do Início.

## Máquina

Node em BelowNormal, um filho por vez. No começo o Windows informava estado «ocupado» (`SHQueryUserNotificationState` = 2);
a janela da frente era um seletor de arquivo pequeno e não havia jogo à vista, então a prova seguiu.
