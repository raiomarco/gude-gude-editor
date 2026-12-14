# F98b · O que muda sem Worker

Comparação de 5299be87ce43086fd786c780f135676cb8c8be94 com 39f4f3be1c980240afc931c98cd627ae50eac805. Usei o diff com contexto zero para numerar pela candidata. O caminho normal do editor entregue preserva o resultado e o escalonamento explícito sem Worker. Há diferenças observáveis de ordem síncrona, tratamento de exceção e custo potencial.

| Arquivo e linhas | Efeito |
| --- | --- |
| editor.js 32 | Sai uma ligação de importação. O módulo fisica.js já é dependência direta pelos demais nomes e externo.js já importa prepararPista. Mesmas dependências em tempo de execução. |
| editor.js antes 670, externo.js 169–172 | A chamada sai de antes de aoPrepararTeste e passa para o primeiro ramo dele. Sem Worker, o primeiro operando de OU é verdadeiro nas duas versões. A mesma montagem entra uma vez em prepararPista no mesmo callback ocioso. |
| externo.js 281 e 291 | Somente recomecarNoWorker passa true e usa motor.lugares ao mostrar a simulação. recomecar sai por esse caminho apenas com querWorker e Worker disponível. |
| externo.js 298, 305–306 | O motor local continua chamando a função sem argumento. Há inicialização do parâmetro padrão false e um desvio a mais depois da mesma semente. O curto-circuito evita a nova chamada a noCheckpoint. O ramo anterior continua produzindo o mesmo objeto com quantas, semente e lugares. Nenhum objeto de checkpoint novo é criado localmente. |
| teste-no-worker.js 204 | No recebimento de pronto, guarda a lista devolvida em motor.lugares antes de aplicar o retrato. O módulo só é importado dinamicamente nos dois caminhos de Worker. |
| teste-worker.js 3, 96, 251–252 | Importa lugaresNoCheckpoint, inclui lugares em pronto, extrai checkpoint e quantas e, havendo checkpoint, prepara e localiza a fila na cópia das opções usada pelo mundo. Nada disso executa no motor local. |

## Ordem e custo

O único chamador de abrirEditor no produto fornece aoPrepararTeste. A revisão, o setTimeout de 200 ms, requestIdleCallback, o limite de 8 ms e a repetição se ocupado permanecem iguais. Na base, depois das verificações, o editor prepara, consulta o callback opcional, cria a função de revisão e entra na função async. Na candidata, a consulta, a criação dessa função, a entrada na função async com a criação de sua Promise e o teste de querWorker precedem o preparo. Ele continua síncrono, antes de qualquer await, e a Promise é ignorada. Não há novo timer, tarefa, reação de Promise, espera por importação ou microtask explícita. O mesmo cache por pista e as mesmas grades permanecem na página. Não se pode inferir a alocação interna do JIT apenas do fonte.

As versões seriam distinguíveis por um hospedeiro externo sem callback (perderia esse aquecimento), por uma exceção no preparo (lançamento no callback ocioso vira rejeição da Promise) ou por observação da pilha. Não há equivalência irrestrita. Com Worker indisponível já marcado, o novo ramo também aquece localmente. Uma falha depois de entrar no ramo Worker pode deixar esse aquecimento para a criação local.

Em bytes UTF-8 sem compressão, editor.js perde 60 e externo.js ganha 265 (+205 líquidos carregáveis sem Worker). teste-no-worker.js e teste-worker.js ganham 33 e 247. A quantidade de preparos deslocados entre threads sem Worker é zero. A diferença de tempo do desvio e da nova ordem não é por definição zero.

## O que a F73 exercita

A fita em f5d626d usa os ganchos da R6c e R6c-2. abrir oculta o editor e chama aoTestar diretamente. O primeiro quadro usa desenharSimples com SIM_VAZIO, antes da simulação e da obtenção das opções. As duas definições vêm sem checkpoint. A instrumentação injeta lugaresEspalhados com 1.000 posições no lugar do cálculo de lugares, antes do ramo local de checkpoint. A preparação ociamente agendada não é parte desse percurso. Os 2 e 9 ms controlam a decisão dos ladrilhos do 3D. Na abertura o custo inicial da fita é sempre 2 ms.

Mesmo nesse percurso com Worker, a candidata faz um teste adicional de noCheckpoint e devolve os 1.000 pares em pronto por clonagem estruturada, além de manter a lista no motor. A base usa as posições que já estavam na página. O caso sintético difere da largada real por bandeira com 30 bolinhas. Os ganhos medidos na F98 para essa largada não são o tempo deslocado na F73. A câmera dos quadros 3D é o argumento efetivo de desenharQuadro. A F98 comparou teste.cam e dimensões na abertura. A F98b captura também o parâmetro efetivo de desenharSimples após o valor padrão ser aplicado.
