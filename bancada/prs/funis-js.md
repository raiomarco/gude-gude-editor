# A boca e os pinos do funil procuram só por perto

Parte 1 do spike. O rascunho local `pr/funis-js` (`65054efa4398b9f2a1261e0e97f9dd5e5bbbc04e`) tem um commit sobre a v2.7 (`0741412`) e altera só `fisica.js`.

A grade separa as bacias, os buracos e os pinos por célula. A boca monta a lista na primeira tentativa do passo. Quem já andou entra com a posição nova, quem ainda vai andar entra com a anterior.

A posição de cada integrante continua sendo lida na hora de testar a vaga. Quem sai do cano entra na lista da própria boca no mesmo passo.

O sorteio continua usando a mesma sequência. A reação ao pino fica numa função própria, com os campos de toque iniciados junto com a simulação e a bolinha.

Em Funis com 1.000 bolinhas, a média do passo foi de 21,67 para 15,54 ms e os passos acima de 16,7 ms caíram de 889 para 473. No Funil com pinos, o p99 caiu de 73,99 para 59,58 ms. São medianas de cinco pares na CPU 20 do surge.

Nos controles de 200 bolinhas, o ganho mediano por par foi de -8,3% na Maratona e -5,1% em Cima1. [Tempos por pista e versão](../spike-funis/partes.md#tempos-por-versão)

## Provas na v2.7

Confere as 43 referências de `bancada-2.7`, inclusive pistas extras, de estresse e com queda de blocos, e os 14 snapshots do Rapier. A comparação de pixels da revisão atual ficou pendente por causa da reserva da GPU. [Provas e tomadas](../spike-funis/partes.md)

## Encaixe com os PRs

O merge simulado com `pr/leituras-rapier` pede levar a leitura de velocidade do pino para a função extraída. Com `pr/preparar-pista`, é preciso manter a inicialização do contador de toques na criação do mundo.

`pr/pas-rapidas` e `pr/queda-ladrilhos` já conflitam com a v2.7. As demais branches verificadas aceitam o merge textual. [Recibo por head](../spike-funis/encaixes-partes.json)

A [parte 2](funis.md) é opcional e pode entrar separadamente.
