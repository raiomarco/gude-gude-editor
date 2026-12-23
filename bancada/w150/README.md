# W150: a largada pode se perder com o Worker?

**Sim, está no código.** A janela é o tempo de um passo do Worker, então deve ser raro. Escrito e **não testado**: só leitura e `node --check`.

Linhas do `externo.js` e do `teste-no-worker.js` em `7bf25bcb` (`pr/worker-testar`). Conserto: `v297/worker-largada`, três commits, `externo.js` +5/−3.

## 1. A largada perdida

1. Começo no Início (sem checkpoint). Antes da largada o Worker não adianta passos (`teste-no-worker.js:107-109`), então cada quadro que anda pede um e espera: `externo.js:658-659`, `teste-no-worker.js:119-121`. A promessa fica em `teste.quadroPendente` (`externo.js:590`).
2. Nesse intervalo a pessoa clica. O botão desliga (`:374`) e `largarNoWorker` espera o quadro (`:384`).
3. O passo chega e o quadro segue. Se o navegador tirou a tela durante a espera, `conferirCanvasDoTeste()` lança (`:674`). Um erro no desenho 2D também serve (`:675`). Erro só do 3D não serve: é tratado em `:709-716`.
4. `quadroNoWorker` mostra «não conseguiu desenhar a pista» (`:593`).
5. O mesmo erro sai do `await` da linha 384 e pula `motor.largar()` (`:385`). O `catch` (`:388`) não mostra nada, porque já há um erro na tela (`:250`).
6. O Worker nunca recebe `largar`; `sim.largou` fica `false` e o botão, desligado.
7. Se a tela volta (`:441-442`) ou a pessoa troca o visual (`:400`), o aviso some e o teste segue sem largar. O Espaço só pausa (`:572`). A saída é Recomeçar ou trocar a bandeira.

Não acontece: começando num checkpoint (parado, o quadro não espera o Worker), com a tela já perdida no começo do quadro (`:589` falha antes de haver espera) e sem o Worker (`:377` larga na hora).

## 2. Outras corridas

| Situação | Estado | Por quê |
|---|---|---|
| Espaço enquanto Recomeçar ou a troca de checkpoint espera o Worker | **CONFIRMADA** | `teste.sim` é nulo (`:306`), e o Espaço cai em `pausarTeste()` (`:572`). A corrida nova abre pausada. Sem o Worker, com a física já carregada, a remontagem é síncrona e o Espaço larga |
| Clicar noutra bandeira enquanto a troca anterior espera | **CONFIRMADA** | A bandeira é desenhada com `SIM_VAZIO` (`:613`), mas o clique olha `teste.sim` (`:740`) e se perde |
| Aba congelada ou computador suspenso durante uma espera | HIPÓTESE | O prazo de 20 s ou 60 s (`teste-no-worker.js:138-143`) pode vencer na volta antes de a resposta já enviada ser lida. O Worker seria dado como morto sem estar |
| Suspensão no meio de um quadro | HIPÓTESE | `medirLentidao` (`:672`) conta a espera pelo Worker; acima de 0,5 s o teste pausa como lento |
| Recomeçar com a largada esperando | descartada | `:385-386` conferem o motor; `rodada` muda |
| Trocar de checkpoint entre o clique em Largar e a confirmação | descartada | Vale o último clique; o botão volta ligado |
| Fechar o Testar em qualquer espera | descartada | `fechar` solta as esperas (`teste-no-worker.js:144-150`) e `vez` barra o resto |
| Aba só escondida | descartada | As mensagens continuam; o próximo quadro anda no máximo 4 passos |
| Worker morre antes de ficar pronto | descartada | `pronto` é rejeitado e `:278-283` segue no modo normal |
| Worker morre com a largada esperando | descartada | A largada se perde junto com a corrida, mas o aviso fica e manda Recomeçar |
| Mensagens fora de ordem | descartada | O canal entrega em ordem; `rodada` e `revisao` jogam fora as velhas |

Demora, não corrida: se o Worker trava sem dar erro e a pessoa clica em Recomeçar antes dos 20 s, a página fala com o mesmo Worker e espera até 60 s em «Carregando a física…». Cada novo clique recomeça a conta. Não mexi.

## 3. Consertos

| Commit | Muda | Limite |
|---|---|---|
| `314a67d8` | a largada segue mesmo se o quadro falhar | |
| `3dea9e15` | o Espaço não pausa enquanto o Worker remonta a pista | o Espaço é ignorado, não guardado: é preciso apertar de novo |
| `1aee65c0` | a bandeira aceita clique enquanto remonta | também na primeira carga, só com `?worker=1` |

Sem `?worker=1`, `teste.motor` é sempre nulo e nada muda. Física e desenho não foram tocados. `git merge-tree` com cada `origin/pr/*`: os mesmos conflitos antes e depois.

## Onde isto tem mais chance de estar errado

1. A tela pode sumir e `isContextLost()` só virar verdade no quadro seguinte. Aí a corrida 1 quase não existe na prática; o conserto continua inofensivo.
2. O Worker de mentira copia os filtros do `teste-worker.js`. Se eu li errado, o teste concorda com o meu erro.
3. O Espaço ignorado pode incomodar mais que uma largada guardada. É escolha de quem decide.

Texto do PR: [TEXTO-PR.md](TEXTO-PR.md). Para rodar: [RODAR.md](RODAR.md).
