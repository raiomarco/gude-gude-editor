# F146: puxar peça da biblioteca monta a pista uma vez, não duas

Código em `v297/biblioteca-uma`, sobre a v2.97 (`d0b95eca`): `editor.js`, +4/−1. **Não testado**; o que falta rodar está em `RODAR.md`.

## Conclusão

A troca de uma linha do relatório A36 (apagar a primeira montagem) **não dá imagem idêntica**. Posição, giro e encaixe resistiram, inclusive no primeiro movimento. O que muda é o aviso «Choque no ar» quando a peça puxada é um Canhão.

A branch leva a primeira montagem com uma guarda: ela roda só se outro dedo mexeu nas peças paradas ou se é a vez de refazer o choque do Canhão puxado.

## O contraexemplo (rodado, 4 s, `dados/contraexemplo.txt`)

Na v2.97, `avisarChoquesNoAr` refaz a conta no máximo a cada 120 ms. Quem chega primeiro é a montagem **de antes do ímã**, com o Canhão no giro de entrada (45°); a segunda, já encaixada, acha a conta recém-feita e a reaproveita. Logo, a v2.97 desenha o choque de um lugar onde o Canhão não está. Sem a primeira montagem, a conta sai do lugar certo, e a imagem muda.

`canhoes-8`, primeiro movimento, Canhão encaixado em (−1065, 0) com giro −180: a v2.97 desenha um choque em (−541, 540); sem a primeira montagem, nenhum. Em 102 movimentos, 9 com choque diferente. Com a guarda, 0.

Não depende do relógio solto: acontece com ele fixo, a cada vez que a conta é refeita. Ao soltar, `reanalisar()` recalcula e os dois lados ficam iguais. É um defeito da v2.97 que a troca pura conserta; aceitar isso é decisão da liderança.

A diferença `telaDiferente` 10 contra 9 é do contador: na `pura`, o padrão listrado (`createPattern`, criado no primeiro choque desenhado) nasce em outro movimento.

## Tentativas de derrubar

| Ponto | Resultado, por leitura |
|---|---|
| Primeiro movimento: a `analise` não conhece a peça | Aguenta. `imaPara` tira as pontas de `rascunho.blocos` por `conexoesDoBloco`; da `analise` só usa `ligacoes`. `alinharTurbo` só usa as zonas, e peça solta não cria zona. |
| A análise anterior tem a peça encaixada em alguém | Não muda nada. O ímã ignora ligação que envolve a peça que anda. |
| Ligação velha entre paradas | Nem ela decide: ponta ligada tem a ponta da vizinha a menos de 1,5 px, e `tomada` já recusa ponta com outra a menos de 40 px. O conjunto `ocupadas` é redundante. |
| Colar com Ctrl+V no meio do gesto (a peça deixa de ser a última) | Coberto pelo mesmo motivo. |
| **Dois dedos**: um arrasta uma peça parada, o outro puxa a nova | **Derruba a troca pura.** O arrasto muda os blocos e deixa `montagemPendente`; sem montar, o Turbo se alinharia pela zona velha. A guarda cobre. |
| Ctrl+Z no meio do gesto | A peça sai do rascunho e o ímã lança erro, como na v2.97. A análise que fica é a completa, em vez da rápida; o desenho 2D não usa a diferença (`ladoDasParedes`). |
| Pontas empatadas | A ordem vem de `rascunho.blocos`, igual nos dois lados. |
| `jogo`, Portal, Botão, Porta | Só entram na montagem final, que continua. Porta e Rosa nascem ao soltar. |
| Pista vazia; sair e voltar da área | Sem ponta, o ímã devolve nada. A área só é olhada ao soltar. |

## O que muda e a tela não mostra

Se a peça puxada não é Canhão e a pista tem dois ou mais, o campo `depois` do choque («continuam», «caem da pista») passa a ser calculado com a peça já encaixada. Por leitura, o voo de um canhão parado também poderia mudar, se a peça encaixada nele mudar a largura que chega. Nenhum código lê o campo `depois`, e o choque só é desenhado para o canhão escolhido, que durante o gesto é a peça puxada. A prova conta esses casos em `choqueForaDaTela`. Para igualar também isso, basta tirar `tipo === "canhao"` da guarda, ao custo de uma montagem a mais a cada 120 ms.

## Com os relógios soltos

- **8 ms (encontros):** na v2.97, se a primeira montagem do gesto passa de 8 ms, a segunda já sai sem abrir as paredes. Agora a primeira imagem do gesto pode mostrá-las abertas e a seguinte, fechadas. Só acontece se a última montagem completa ficou abaixo de 8 ms.
- **120 ms (choques):** a conta pode cair um movimento antes ou depois. Em pista pesada, com movimentos de mais de 120 ms, o Canhão puxado monta sempre duas vezes e **não ganha nada**.

## Mescla

`git merge-tree` limpo com `v297/arrasto-reuso` e `v297/ima-grade`. Contra as branches `pr/*` do origin, só `pr/ima-editor` ganha conflito em `editor.js` por causa desta mudança.
