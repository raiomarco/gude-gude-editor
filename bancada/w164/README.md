# W164 · teto do desenho 3D

Protocolo anterior à primeira medida. Base d0b95eca, Maratona cima4, Testar em 3D, pista toda, 1280 × 720 CSS. Para 200, 1.000 e 5.000, DPR 1 e 2, CPU 1×. Também 1.000 DPR 1 CPU 4× via CDP. Chrome headless shell, ANGLE Metal e Canvas 2D acelerado conferidos em cada tomada. Um Chrome novo por vez. Seis rodadas por célula, alternando V T V2 A e A V2 T V. V2 repete V. A espera ocupada de 5 ms em A fica dentro da cronometragem do desenho.

## Regra

Após 3 s desde Largar, medir 5 s. Por tomada, mediana e P95 (posto superior) do intervalo de início a início de callback real, e mediana do tempo JS de desenharQuadro (inclui submissão, sem esperar a GPU). Por métrica e célula, ruído R = mediana de |V − V2| nos seis pares. Ganho somente se a mediana das diferenças pareadas V − T superar R e pelo menos 5 das 6 diferenças superarem R. Mesmo critério com A − V para atraso. Sem seis rodadas completas, só descrição. A métrica principal é o intervalo mediano em 1.000. Com ambos perto de 16,7 ms, informar a saturação a 60 Hz mesmo que haja diferenças pequenas. JS não se soma ao intervalo. Não extrapolar o teto para ganho real de WebGL.

## Intervenção

Somente respostas HTTP locais em memória. Em T ignorar as quedas, chegadas, mortes, entrada no funil e as pinturas em voo e dentro do canhão. Pular a preparação específica das vivas no chão, suas sombras de contato, atlas, skins e luz. Manter a coleta dos voos para o disparo do canhão, efeitos de choque, ordem e todas as peças, inclusive pinos, canhões e portais. Não usar d.pular, pois pula.size muda o cache da plataforma. Em 5.000 repetir a porta do spike bolinhas-webgl-2, ampliando limite de teste e capacidade de montarPista para criarSimulacao. Em 200 e 1.000 a largada continua com capacidade 1.000.

Semente 123456789, largar antes do primeiro passo. Manter o acumulador, limite de passos e relógio reais. Comparar estado de todas as bolinhas após o mesmo número de passos, completando fora da janela se necessário. CPU alheia acima de 25% invalida a tomada, repetir na mesma posição. Parar com jogo ou tela cheia. Trava de aud/m162 e sondas adaptadas de aud/janela-2412-dados (F143b).

## Execução e dados

No Mac descrito no pedido, dentro de bancada/w164, executar `nohup bash rodar.sh > /tmp/w164-mac.log 2>&1 </dev/null` e depois `node contas.mjs`. O lote retoma pelo id aceito em dados.jsonl. Cada processo Node deixa de iniciar tomadas aos 135 s. O invólucro retoma no código 4 e sai com 5 ao identificar tela cheia ou jogo segundo os indicadores M162 (barra de menus e RobloxPlayer acima de 500 MB). O lote usa o Playwright e o Chromium locais indicados em lote.mjs. Para uma repetição independente usar diretório de saída limpo com cópias dos roteiros dentro do repositório.

A exposição de abrirDefinicao e a dispensa apenas do erro de campo na entrada do editor seguem a F143b. A pista oficial excede o campo. A validação de montarPista no Testar continua ativa. O roteiro aciona Centralizar e Largar na montagem, fixa somente a semente e não interfere no integrador. A checagem de CPU usa o total do Mac descontando a árvore da medida, da entrada em Testar até o fim da corrida observada, antes da conferência de estado. Também há uma leitura de 700 ms antes de abrir o Chrome. O valor registrado tem uma casa decimal como em M162.

Cada linha de dados.jsonl traz célula, rodada, braço, relógio, CPU, GPU, câmera, passos, assinatura e q. Cada item de q contém início do callback relativo à largada, timestamp do requestAnimationFrame, duração JS e passo acumulado. Tempos em ms. Inclui aquecimento e o primeiro quadro a partir de 8 s, excluídos das contas. Para os intervalos, ambas as pontas devem estar em [3000, 8000). A assinatura SHA-256 cobre a ordem de chegada e saída e, em ordem de criação, id, vida, posição, giro, velocidade linear se disponível, altura de voo e início de tubo no passo 500. O roteiro completa os passos restantes após fechar a janela. É uma comparação do estado observável das bolinhas, sem serializar o motor inteiro.

contas.mjs grava tomadas.csv e resultados.md. A seção de medidas de RESUMO.md é a saída de resultados.md. O tempo JS inclui o custo da chamada de desenho, inclusive eventual espera por recursos do navegador. A espera ocupada de A usa tempo de parede mesmo em CPU 4×.

Opcionalmente, ate.txt com instante ISO em UTC encerra novas tomadas no horário limite (código 6).

esperas.csv registra as verificações prévias acima do limite desde 17:26:47 UTC, quando essa gravação foi acrescentada. A trava estava ativa desde a primeira tomada. As leituras prévias não entram na contagem de tomadas descartadas.
