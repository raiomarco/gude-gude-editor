# F128 · Desenho inteiro depois de enviar a pista

**Manter como experimento.** A candidata passou na abertura e nos três primeiros quadros e repetiu a física de referência. O clique piorou a 1× e os dois pares a 4× discordaram no sinal. A hipótese de que a ordem de criação explica sozinha a F123 continua sem confirmação.

## O que mudou na F123

Na v2.97, criarDesenho captura a versão da arte e resolve imagens, texturas, manchas e cor média. Orienta os pisos, cria a sombra da plataforma e em seguida a do piso. Prepara os canvases de contato das bolinhas, caixas e mapa vazio de ladrilhos. O atlas ainda é nulo. Os ladrilhos, o atlas e a superamostragem dos canhões são trabalho do quadro.

Na F123, o piso pôde começar antes da captura de arte e da plataforma. Na ocorrência da Cima4, as 13 tarefas já tinham terminado. Isso inverteu as duas sombras e atravessou fronteiras de tarefas. A ordem das operações dentro do piso e a posição relativa do atlas e dos ladrilhos permaneceram iguais. Os 504.018.376 bytes conferidos na F123 vieram de leituras isoladas. A F123 não guardou as superfícies intermediárias da tomada que falhou.

## Localização da diferença

Reanalisei os RGBA da F123 em 527aba797300b8effa92617010301474c0ffa550. A máscara é idêntica nos três quadros, SHA-256 dos índices 21fb2fbec05fa6e2ecfbc4995be7e1fe47ad85f49b316f0f0d6589cdcd2991e5. Os deltas de canal variam ligeiramente. A segunda variante da base altera 108 pixels no primeiro quadro, só 56 em comum com os 19.166 da F123. A reprovação em 0/302 permanece.

O zoom 0,012406605562353177 com DPR 1 dá nível −6. A 9 ms o orçamento de 8 ms já se esgotou. Sem ladrilhos anteriores o desenho usa o nível −8 e guarda quatro ladrilhos. A origem da pista projeta-se perto de (694,16, 83,45). A região x=404…695, y=82…719 encaixa no ladrilho de índice (−1, 0), inclusive a margem de cópia e a filtragem. São 19.043 centros de pixel nesse quadrante e 123 colados às duas bordas. Reusar esse ladrilho explica a persistência da mesma máscara com o restante da cena em movimento.

O piloto no mesmo Chrome voltou aos hashes comuns da base. As intervenções abaixo usam a F123, RTX, Cima4, DPR 1, 9 ms, sem Worker. A comparação é com o primeiro controle de cada trio. As contagens são do primeiro quadro. Só o filtro médio variou, com 21.482 no terceiro.

| Intervenção | Pixels por quadro | Máximo por canal |
|---|---:|---:|
| Forçar o contexto do ladrilho (−1, 0) em software | 37.196 | 96 |
| Ler 1 pixel do destino antes da cópia do piso | 2.349 | 3 |
| Ler 1 pixel do destino depois da cópia | 0 | 0 |
| Ler 1 pixel da fonte antes da cópia | 0 | 0 |
| Qualidade média de interpolação só na cópia | 21.483 | 24 |

Forçar software no ladrilho reproduz os limites exatos e atinge 19.108 dos 19.166 pixels, mas só 35 chegam à mesma cor da F123. A mudança do ponto de leitura mostra que separar comandos no destino basta para alterar a composição.
**Reprodução exata na [11ª repetição](dados/repetir-11.jsonl).** Depois de capturar os três quadros, li as duas sombras e os quatro ladrilhos das mesmas páginas. Os três SHA-256 históricos da F123 reapareceram juntos (a9888de71451, 20e05bc0dc76 e a6b9cf809539), com 19.166 pixels diferentes e máximo de 18 por canal em cada um. A sombra do piso f759dfcd e a da plataforma b49f0c10 coincidiram nos 36 registros. Dos quatro ladrilhos, só mudou −8|−1|0. Seu hash 02caf931 passou a 17075dac. A diferença já estava no conteúdo armazenado antes da reutilização, o que exclui uma divergência restrita à cópia final na tela ou ao atlas das bolinhas.

A série diagnóstica parou ao reproduzir o caso. Foram 10 tomadas comuns e uma exclusiva da F123, além de 24 comuns e uma rara da base. Na [quarta repetição](dados/repetir-4.jsonl), a variante rara da base 8c83381d também mudou apenas esse ladrilho, para 82378042. Os 25 controles desta sonda complementam o diagnóstico, sem substituir os 302 da F123. As intervenções artificiais da tabela não reproduziram os hashes. O mecanismo interno que mudou a rasterização do ladrilho continua em aberto. Para separar a inversão das sombras da divisão em tarefas, testar a inversão síncrona e as fatias com plataforma já criada, registrando as superfícies após o quadro. Uma captura do Chromium com os comandos de pintura do ladrilho permitiria investigar qual operação divergiu.


## Candidata e prova

Base de implementação origin/pr/worker-testar em 7bf25bcb9138860082cd94c5825d9a6ac21dacce. A [candidata](candidata.diff) v297/desenho-antes em 23e6ce6ff50eaa41bdc948336807afb4893b352a altera só externo.js, com dez inserções e uma exclusão. abrirMotorDoTeste envia criar antes de retornar. Em 3D, se ainda faltar o desenho, o chamador prepara tudo na página antes de aguardar motor.pronto. Falha de preparo volta ao tratamento do primeiro quadro. A física local e o modo simples não antecipam o desenho. O momento em relação à carga de arte ainda pode mudar. O renderer mantém a verificação de versão da arte no quadro.

A referência visual foi d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b para ambos os modos, como na F123. Chrome for Testing 159.0.8154.6 em Xvfb, RTX 4090 Laptop via Vulkan e SwiftShader com Canvas 2D em software. Cada série cruzou DPR 1 e 2, 2 e 9 ms, com e sem Worker, 1280 × 720 CSS. Cima4 e Tudo Caro usaram 1.000 bolinhas e 198 canhões usou 200. As 48 tomadas da candidata com Worker registraram preparo antecipado. As 48 locais não anteciparam.

| Série | Trios | Controles | Aberturas | Quadros 3D | Exclusivas |
|---|---:|---:|---:|---:|---:|
| Espera pelo desenho com Worker | 48 | 102 | 48 | 144 | 0 |
| Liberação normal após a abertura | 48 | 102 | 48 | 144 | 0 |

Todas as câmeras efetivas e assinaturas de estado coincidiram. Na primeira série, a base variou no primeiro quadro da Cima4, RTX DPR 1, 2 ms, perfil com Worker (4/1), e nos três da Tudo Caro, RTX DPR 2, 9 ms, perfil local (1/3/1). Na natural, os três da Tudo Caro nesse DPR e custo variaram nos dois modos (1/4). Os arquivos registram as frequências e os hashes completos. Todos os hashes da candidata estavam no conjunto de controles do próprio caso. Não houve gatilho de 300 tomadas. Este recorte não cobre a corrida longa, R5 ou seis cortes.

Física em bancada/conferir.mjs comparar contra origin/bancada-2.97, 39535c19b2e2a7419da390d8d965c381053ea816. Os 57 casos e os dois casos de desvio coincidiram. O controle negativo acusou as mesmas duas diferenças na base e na candidata.

## Clique até a leitura

Tudo Caro, Worker nas duas versões, SwiftShader, DPR 1, 200 bolinhas, semente 123456789, 3D selecionado. Duas ordens invertidas por taxa CDP na página. O fim é a leitura de um pixel após as bandeiras. Não mede apresentação no monitor. A taxa CDP não garante desaceleração igual do Worker.

| CDP | Base em s | Candidata em s | Média em s | Variação |
|---|---|---|---|---:|
| 1× | 9,11 / 13,12 | 13,65 / 14,04 | 11,11 → 13,84 | +24,6% |
| 4× | 32,61 / 18,19 | 20,75 / 29,56 | 25,40 → 25,16 | −1,0% |

A primeira cópia passou de 3,48 s e 12,62 s em média para até 0,1 ms. A página recebeu a simulação aos 6,49 → 13,04 s e 8,48 → 21,59 s em média. O preparo síncrono da candidata tomou 83–92 ms a 1× e 328–545 ms a 4×. O relógio não separa o término da física no Worker da espera para processar a resposta na página. Antes de promover, medir esse intervalo e a latência de Voltar. A primeira alternativa a testar é registrar o instante de envio da resposta dentro do Worker e cruzar com as tarefas de raster na página. Uma segunda é reaproveitar o desenho em reaberturas com invalidação por pista, arte e contexto.

Veja [reprodução](REPRODUZIR.md), [conferidor](conferir.mjs) e [dados](dados/).
